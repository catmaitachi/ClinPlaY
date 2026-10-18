# Módulo: identidade

Estado: funcional fechado em 10/10/2026. Depende de: `plataforma`.

## Objetivo

Saber quem é a pessoa, qual o papel dela e se a conta pode usar o sistema. Cuida
do cadastro, do login, do perfil, das preferências, dos dispositivos conectados,
dos conselhos, do aceite de documentos e do modo seguro.

## Atores

Visitante, paciente, profissional, administrador.

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| IDE-01 | A pessoa se cadastra e entra com e-mail e senha, ou com Google | `[D:P6]` `[V:RF01]` |
| IDE-02 | O e-mail é confirmado por um código de 6 dígitos, não por link | `[D:P6]` |
| IDE-03 | No cadastro a pessoa escolhe ser paciente ou profissional | `[T]` `[V:RF02]` |
| IDE-04 | O perfil tem nome, telefone, data de nascimento e foto | `[DC]` |
| IDE-05 | O profissional informa registro, conselho e especialidade | `[D:P8]` |
| IDE-06 | O perfil é criado por uma chamada do cliente à API depois do cadastro, e repetir a chamada não duplica nada | `[D:A2]` |
| IDE-07 | A pessoa sai do sistema e recupera a senha | `[V:RF03]` `[D:A1]` |
| IDE-08 | A conta está em um de quatro estados: pendente, ativa, bloqueada ou desabilitada | `[D:P2]` |
| IDE-09 | O cadastro de administrador fica num caminho escondido, nasce sem acesso e depende da aprovação de outro administrador | `[D:P4]` `[T]` |
| IDE-10 | A pessoa vê e edita o próprio perfil | `[V:RF04]` |
| IDE-11 | Cinco preferências de apresentação ficam guardadas no servidor e seguem a pessoa entre aparelhos: tamanho da fonte, tema, reduzir movimento, alto contraste e reduzir transparência | `[D:P7]` |
| IDE-12 | A pessoa desabilita a própria conta e pode reativá-la; a exclusão definitiva acontece depois de um prazo | `[D:P3]` |
| IDE-13 | Desabilitar a conta encerra as sessões nos outros aparelhos | `[D:A9]` |
| IDE-14 | A pessoa vê os dispositivos conectados, encerra um deles ou todos os outros | `[D:A9]` `[V:RF05]` |
| IDE-15 | Um dispositivo encerrado perde o acesso na requisição seguinte | `[D:A9]` |
| IDE-16 | A lista de conselhos é pública, porque o cadastro precisa dela antes de existir sessão | `[D:P8]` |
| IDE-17 | Termos de uso e política de privacidade são versionados, e o aceite de cada conta fica registrado com data e origem | `[D:V8]` `[DC]` |
| IDE-18 | O profissional liga e desliga o modo seguro | `[D:V5]` |

## Regras

### O que cada situação alcança

`[D:A3]` `[D:P2]`

| Situação da conta | O que alcança |
|---|---|
| Entrou, mas ainda sem perfil | Só criar o perfil |
| Pendente ou bloqueada | Só ler o próprio estado, para a tela explicar o que está acontecendo |
| Desabilitada | Ler o próprio estado e reativar |
| Ativa, com documento novo sem aceite | Só ler e aceitar o documento |
| Ativa | O que o papel dela permite |

### Estado ao nascer

`[D:P4]` `[R:IDE-Q1]` `[R:IDE-P1]`

| Papel | Nasce | Observação |
|---|---|---|
| Paciente | Ativa | |
| Profissional | Ativa | Ninguém confere o registro no MVP |
| Administrador | Pendente | Fica assim até outro administrador aprovar ou recusar |

"Bloqueada" é reservado para a conta que um administrador decidiu bloquear, ou
para o pedido de administrador que foi recusado.

### Profissional sem verificação

`[D:P5]` `[R:IDE-Q1]` Não existe validação por gov.br, e não existe o estado
"não verificado". O profissional declara registro e conselho. A dupla registro
mais conselho é única no sistema. Um administrador pode bloquear a conta com
registro falso.

### Uma conta, um papel

`[D:P1]` `[R:S5]` Quem é profissional e quer ser paciente em outra clínica usa
outra conta, com outro e-mail.

### Perfil

`[R:IDE-P2]` `[R:IDE-P3]` `[R:IDE-Q2]` `[R:IDE-Q3]`

- O e-mail é credencial do Supabase Auth e não é alterado pelo perfil. A troca
  de e-mail fica fora do MVP.
- A foto é recortada no aparelho antes do envio. Aceita JPEG, PNG e WebP, com
  até 5 MB.
- O paciente não informa CPF.
- O registro e o conselho do profissional podem ser corrigidos por ele mesmo.

### Desabilitar e excluir

`[D:P3]` `[R:S3]`

- Desabilitar é decisão do dono. A conta sai de todas as buscas e listas, as
  sessões nos outros aparelhos caem, e ela pode ser reativada pelo dono a
  qualquer momento dentro do prazo.
- **6 meses** depois de desabilitada, a conta é excluída: os dados pessoais são
  apagados, e a credencial no Supabase Auth também.
- O que a pessoa fez dentro de uma clínica (acompanhamentos, execuções,
  exercícios criados) continua lá, sem identificação: aparece como "conta
  removida". `[R:A13]` O mecanismo: a exclusão apaga a credencial no Supabase
  Auth; a FK em cascata (PLA-03) apaga a linha da conta e os dados pessoais
  com ela; as referências dos outros módulos para a conta são anuláveis e
  `on delete set null`, e a tela mostra "Conta removida" quando a referência é
  nula.
- O responsável por uma clínica não desabilita a conta sem antes passar a posse
  ou excluir a clínica. `[R:CLI-Q3]`

### Documentos e aceite

`[D:V8]` `[R:IDE-Q4]` `[R:IDE-P4]`

- Os documentos são os termos de uso e a política de privacidade. Cada um tem
  versões, e só uma versão está em vigor.
- O cadastro exige o aceite das versões em vigor.
- Quando o administrador publica uma versão nova, cada conta precisa aceitá-la
  no próximo acesso para continuar usando. Até aceitar, ela só lê e aceita o
  documento.
- Cada aceite guarda a conta, a versão, a data, o IP e o agente do navegador.

### Modo seguro

`[D:V5]` `[R:IDE-Q5]` É uma opção do profissional, para quando a tela dele pode
ser vista por outra pessoa. Ligado, o servidor deixa de enviar a ele, em
qualquer tela:

| Some | Continua visível |
|---|---|
| Telefone, e-mail, data de nascimento e foto do paciente | Primeiro nome e inicial do sobrenome |
| A observação escrita dos feedbacks | Nível de dificuldade, adesão e progresso |

Quem aplica é o servidor, não a tela. O modo seguro não muda o que o paciente vê
nem o que outros profissionais veem.

### Dispositivos

`[D:A9]` A lista mostra tipo de aparelho, navegador, IP e último acesso, e marca
qual é o aparelho atual. Encerrar o aparelho atual não é feito por aqui: é o
"sair".

## Entidades

| Entidade | Campos |
|---|---|
| Conta | id (o mesmo do usuário no Supabase Auth), e-mail, nome, telefone, nascimento, foto, papel, estado, data em que foi desabilitada, preferências |
| Profissional | registro, conselho, especialidade, modo seguro |
| Paciente | sem campo próprio |
| Administrador | sem campo próprio |
| Conselho | nome, número, UF |
| Documento | tipo, versão, conteúdo, publicado em, em vigor |
| Aceite | conta, documento, data, IP, agente |

## Tempo real

- Aprovação, bloqueio ou desbloqueio de uma conta chega a ela na hora.
- Um dispositivo encerrado é derrubado na hora.
- Uma preferência trocada num aparelho chega aos outros.
- Uma versão nova de documento chega a quem está com o sistema aberto.

## Decisões por delegação

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar.

| Id | Assunto | Decisão |
|---|---|---|
| IDE-Q1 | Verificação do profissional sem gov.br | Ninguém confere no MVP. Registro mais conselho é único, e o administrador pode bloquear |
| IDE-Q2 | CPF do paciente | Não é pedido |
| IDE-Q3 | Troca de e-mail | Fora do MVP |
| IDE-Q4 | Versão nova de documento trava a conta? | Sim, até aceitar |
| IDE-Q5 | O que o modo seguro esconde | Contato, nascimento e foto do paciente, e a observação dos feedbacks |
| IDE-Q6 | Prazo entre desabilitar e excluir | 6 meses |
| IDE-P1 | Estado do administrador que se cadastra | Pendente |
| IDE-P2 | E-mail no perfil | Não é alterado por ali |
| IDE-P3 | Foto | Recortada no aparelho; JPEG, PNG ou WebP, até 5 MB |
| IDE-P4 | Aceite | Obrigatório no cadastro e a cada versão nova |

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id.

- **IDE-A01** Um paciente novo, depois de confirmar o e-mail, aceitar os documentos e criar
  o perfil, está com a conta ativa.
- **IDE-A02** O cadastro é recusado sem o aceite das versões em vigor.
- **IDE-A03** Um segundo profissional com o mesmo registro no mesmo conselho é recusado.
- **IDE-A04** Um administrador que se cadastrou sozinho recebe 403 em toda rota de
  administração; depois de aprovado, alcança na requisição seguinte, sem entrar
  de novo.
- **IDE-A05** Uma conta bloqueada perde o acesso na requisição seguinte ao bloqueio.
- **IDE-A06** Uma conta desabilitada só consegue ler o próprio estado e reativar.
- **IDE-A07** Desabilitar a conta num aparelho faz os outros receberem 401.
- **IDE-A08** Uma conta desabilitada há mais de 6 meses não existe mais, nem no Supabase
  Auth, e o que ela fez nas clínicas aparece como "conta removida".
- **IDE-A09** Encerrar um dispositivo faz aquele aparelho receber 401 na requisição
  seguinte.
- **IDE-A10** Depois de publicada uma versão nova de documento, uma conta ativa recebe erro
  em qualquer outra rota até aceitar.
- **IDE-A11** Com o modo seguro ligado, a resposta da API para aquele profissional não
  contém telefone, e-mail, nascimento, foto nem observação de feedback de
  nenhum paciente.
- **IDE-A12** O perfil não aceita um id de conta vindo do corpo da requisição.

## Situação no código

Medida em 17/10/2026 sobre `services/`. O plano é o de
[identidade](../../docs/superpowers/plans/2026-10-17-02-identidade.md).

| Requisito | Situação | Evidência e lacuna |
|---|---|---|
| IDE-01 | Atende | Login por e-mail e senha e por Google (`features/auth/api.ts`) |
| IDE-02 | Atende | `VerificarEmailPage`, código de 6 dígitos |
| IDE-03, IDE-04, IDE-05 | Atende | `CadastroForm`, `RoleTabs`, `ProfessionalFields`; o profissional é a entidade `Fisioterapeuta` |
| IDE-06 | Atende | `PerfilService.criar` é idempotente e usa o `sub` do token; falta o teste que fixa isso |
| IDE-07 | Atende | `EsqueciSenhaPage` e `RedefinirSenhaPage` |
| IDE-08 | Divergente | `StatusConta` tem `INATIVO`, `ATIVO` e `BLOQUEADO`, e `INATIVO` vale por dois estados conforme `desabilitadoEm` |
| IDE-09 | Divergente | O administrador nasce `BLOQUEADO` e é liberado à mão no banco; `UsuarioAdminService.gerenciavel` recusa qualquer administrador, então o painel não aprova ninguém |
| IDE-10 | Atende | `PerfilPage`, `PUT /api/me` |
| IDE-11 | Parcial | As cinco preferências são guardadas (`Preferencias`); não chegam em tempo real aos outros aparelhos |
| IDE-12 | Parcial | Desabilitar e reativar existem; o prazo é de 2 anos (`Usuario.RETENCAO_APOS_DESABILITAR`) e o coletor marca `deletadoEm` sem apagar a credencial no Supabase nem anonimizar o que a pessoa fez |
| IDE-13, IDE-14, IDE-15 | Fora da main | A branch `feat/gerenciar-dispositivos` tem o módulo `sessions` (2 commits à frente da main, 3 atrás) |
| IDE-16 | Atende | `GET /api/conselhos` público |
| IDE-17 | Ausente | Termos e privacidade são páginas estáticas (`features/institucional`), sem versão nem aceite |
| IDE-18 | Ausente | Só existe o ícone do escudo |

Divergências de modelo que o plano corrige:

- O registro do profissional é único sozinho (`Fisioterapeuta.registro`,
  `unique = true`); a spec pede a dupla registro mais conselho.
- `Fisioterapeuta.cpf` e `isVerificado()` existem para uma validação por gov.br
  que saiu da spec `[D:P5]`.
- O papel se chama `FISIOTERAPEUTA` no código e `PROFISSIONAL` no glossário `[D:A12]`.
