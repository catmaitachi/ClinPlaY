# Spec do sistema: ClinPlaY

Estado: funcional fechado em 10/10/2026. Não há pergunta em aberto. Desde
17/10/2026 esta spec é o alvo de uma evolução do código existente, não de uma
reescrita ([D:A11](decisoes.md)).
Como ler as marcas `[T]`, `[D:x]`, `[R:x]`, `[V:RFnn]` e `[DC]`: ver
[README.md](README.md).

## 1. Objetivo

O ClinPlaY é um **CRM para clínicas de fisioterapia**: agenda, pacientes,
equipe e tratamentos num lugar só, com o exercício de casa virando jogo para o
paciente. Para o profissional, é a gestão da clínica e o acompanhamento de cada
paciente entre uma consulta e outra. `[T]` `[D:S-L1]`

Em uma frase por lado:

- **Paciente:** recebe exercícios prescritos, executa cada um com um minijogo nos
  intervalos propostos, registra como foi e vê o próprio progresso. `[T]`
- **Profissional:** prescreve, acompanha feedback, progresso e adesão, e
  administra a clínica onde atua. `[T]`
- **Administrador do sistema:** cuida de usuários, planos, cupons, conselhos e
  estatísticas. `[T]` `[D:V7]`

### O MVP

O MVP são os 12 módulos desta spec, na ordem da seção 4. Nada foi adiado.
`[D:M2]` A cobrança funciona de ponta a ponta, sobre um gateway simulado: o
fluxo é o de verdade, o dinheiro é de teste. `[D:M1]`

## 2. Atores

| Ator | Quem é | Origem |
|---|---|---|
| Visitante | Quem ainda não tem conta ou não entrou | `[V:RF01]` |
| Paciente | Conta com papel de paciente. Bem passivo: cria conta, pesquisa clínicas públicas, recebe convites, executa o que foi prescrito. Antes de ter conta, ele pode já existir na clínica como paciente sem conta, só com nome e contato | `[T]` `[D:CLI-L1]` |
| Profissional | Conta com papel de profissional (fisioterapeuta), com registro em um conselho | `[T]` `[D:P8]` |
| Responsável pela clínica | O profissional dono de uma clínica. Não é um papel de conta: é uma permissão dentro de uma clínica | `[T]` `[DC]` |
| Profissional com permissão | Profissional que recebeu do responsável uma ou mais permissões de gestão naquela clínica | `[T]` `[V:RF13]` |
| Administrador do sistema | Conta com papel de administrador, separada de profissional e de paciente | `[T]` `[D:P1]` |

Uma conta tem exatamente um papel. `[D:P1]`

## 3. Glossário

O vocabulário abaixo vale para a spec, o código e a interface. Sinônimos antigos
ficam registrados para quem ler os documentos anteriores. `[D:V12]`

| Termo | Significado |
|---|---|
| Conta | O cadastro de uma pessoa. Tem um papel e um estado |
| Paciente | Quem recebe o acompanhamento |
| Profissional | O fisioterapeuta. Sinônimo antigo: Fisioterapeuta |
| Conselho | Conselho de fisioterapia ao qual o registro do profissional pertence |
| Clínica | Espaço de trabalho onde profissionais e pacientes se vinculam |
| Tag | Identificador curto e único de uma clínica, escolhido pelo responsável |
| Responsável | Profissional dono da clínica. Cada clínica tem exatamente um |
| Vínculo | Relação aprovada entre uma conta e uma clínica |
| Paciente da clínica | O paciente como a clínica o conhece: com conta (ligado a uma conta de paciente) ou sem conta (só nome e contato, até aceitar um convite) |
| Convite | Pedido de vínculo que parte da clínica: um link com código, enviado pelo sistema ao contato da pessoa |
| Solicitação | Pedido que parte de uma pessoa: de vínculo com a clínica, ou de criação ou edição de exercício |
| Permissão | O que um profissional pode gerir dentro de uma clínica |
| Plano | Item do catálogo que define preço e limites de uma clínica |
| Assinatura | Contratação de um plano por uma clínica |
| Clínica operante | Clínica com assinatura ativa, em atraso dentro da carência, ou cancelada ainda dentro do período pago |
| Cupom | Desconto aplicável à primeira cobrança de uma assinatura |
| Gateway simulado | A implementação de teste do gateway de pagamento usada no MVP |
| Conta de recebimento | Para onde vai o valor que os pacientes pagam a uma clínica |
| Exercício | Item da biblioteca de uma clínica, com instruções, vídeo, minijogo e tempos recomendados |
| Minijogo | Jogo do catálogo do sistema que guia a execução de um exercício. Na primeira versão: Bolha e Dash `[D:MIN-Q1]` |
| Configuração de tempos | Séries, repetições, tempo de ida, tempo de volta, descanso e intervalo |
| Acompanhamento | Relação de cuidado entre um paciente e um profissional numa clínica. Sinônimo antigo: Tratamento |
| Prescrição | Um exercício dentro de um acompanhamento, com a personalização daquela ocasião |
| Execução | Uma realização de uma prescrição pelo paciente, do começo ao fim do minijogo |
| Série | Um bloco de repetições dentro de uma execução |
| Repetição | Uma ida seguida de uma volta |
| Descanso | O tempo entre uma série e a seguinte, dentro de uma mesma execução `[D:ACO-Q2]` |
| Intervalo | O tempo, em dias, entre uma execução e a próxima vez em que o exercício tem de ser feito. É obrigatório: o exercício fica bloqueado até ele passar `[D:ACO-Q1]` |
| Liberação | O momento em que o intervalo termina e o exercício volta a ficar disponível |
| Prazo | O tempo que o paciente tem, depois da liberação, para fazer o exercício em dia. Dura um intervalo |
| Perda | Um prazo que acabou sem execução |
| Feedback | O que o paciente registra depois de executar: nível de dificuldade, de 0 a 5, e observação |
| Próxima consulta | A próxima consulta marcada na agenda entre o paciente e o profissional do acompanhamento |
| Adesão dos últimos 7 dias | Execuções feitas divididas pelas previstas nos 7 dias completos antes de hoje; diz se o paciente está em dia (a barra até a consulta saiu em 21/10/2026) |
| Streak | Dias com exercício feitos em sequência, sem nenhuma perda. Uma por paciente |
| Adesão | O quanto o paciente cumpriu do que foi prescrito, visto pelo profissional |
| Consulta | Compromisso na agenda do profissional com um paciente |
| Modo seguro | Opção do profissional que limita a exibição de dados sensíveis de pacientes |
| Histórico | Registro de eventos de gestão de uma clínica |
| Documento | Termos de uso ou política de privacidade, versionado |
| Aceite | Registro de que uma conta aceitou uma versão de um documento |

## 4. Mapa de módulos

| # | Módulo | Responsabilidade | Depende de |
|---|---|---|---|
| 1 | [plataforma](modulos/plataforma.md) | Migrações, contrato da API, cache no servidor, canal de tempo real, armazenamento de arquivos | nenhum |
| 2 | [identidade](modulos/identidade.md) | Cadastro, login, perfil, papéis e estados, preferências, dispositivos, conselhos, aceite de documentos, modo seguro | `plataforma` |
| 3 | [clinicas](modulos/clinicas.md) | Clínica, busca, vínculos por convite e solicitação, permissões, histórico | `identidade` |
| 4 | [assinaturas](modulos/assinaturas.md) | Catálogo de planos e limites, assinatura da clínica, cupons, porta do gateway | `clinicas` |
| 5 | [minijogos](modulos/minijogos.md) | Catálogo de minijogos e o comportamento de cada um | `plataforma` |
| 6 | [exercicios](modulos/exercicios.md) | Biblioteca de exercícios da clínica e solicitações de exercício | `clinicas`, `minijogos` |
| 7 | [agenda](modulos/agenda.md) | Horários disponíveis e consultas do profissional; fonte da próxima consulta | `clinicas` |
| 8 | [acompanhamentos](modulos/acompanhamentos.md) | Acompanhamento, prescrições, intervalo, execução, feedback | `exercicios`, `agenda` |
| 9 | [engajamento](modulos/engajamento.md) | Streak, adesão e gráficos | `acompanhamentos` |
| 10 | [pagamentos](modulos/pagamentos.md) | Cobrança do acompanhamento com repasse à clínica | `acompanhamentos`, `assinaturas` |
| 11 | [notificacoes](modulos/notificacoes.md) | Lembrete push diário, preferências gerais e por clínica | `acompanhamentos` |
| 12 | [administracao](modulos/administracao.md) | Painel do administrador do sistema | todos |

A ordem da tabela é a ordem de construção. O `administracao` cresce junto com
cada módulo que ele administra: a parte de usuários e conselhos nasce com
`identidade`, a de planos e cupons com `assinaturas`, e assim por diante.

Duas mudanças no mapa depois da primeira versão: o módulo `agenda` entrou pela
decisão V2 `[D:V2]`, e passou para antes de `acompanhamentos` porque virou a
fonte da próxima consulta `[R:AGE-Q1]`.

**Limite de plano sem ciclo.** `clinicas` precisa recusar o vínculo que estoura
o plano, mas `assinaturas` depende de `clinicas`. A pergunta "esta clínica pode
ter mais um X?" é uma porta definida em `plataforma` e implementada por
`assinaturas`. `[R:SIS-P4]`

## 5. Modelo de domínio

Visão geral das entidades e de como se ligam. Os campos de cada uma estão no
arquivo do módulo dono.

```mermaid
erDiagram
  CONTA ||--o| PACIENTE : "papel"
  CONTA ||--o| PROFISSIONAL : "papel"
  CONTA ||--o| ADMINISTRADOR : "papel"
  CONSELHO ||--o{ PROFISSIONAL : "registra"
  DOCUMENTO ||--o{ ACEITE : "versão aceita"
  CONTA ||--o{ ACEITE : "aceita"

  CLINICA ||--o{ VINCULO_PROFISSIONAL : "equipe"
  PROFISSIONAL ||--o{ VINCULO_PROFISSIONAL : "atua em"
  CLINICA ||--o{ VINCULO_PACIENTE : "pacientes"
  PACIENTE ||--o{ VINCULO_PACIENTE : "frequenta"
  CLINICA ||--o{ PEDIDO_DE_VINCULO : "convites e solicitações"
  CLINICA ||--o{ EVENTO_HISTORICO : "registra"

  PLANO ||--o{ ASSINATURA : "define limites"
  CLINICA ||--o| ASSINATURA : "contrata"
  ASSINATURA ||--o{ COBRANCA_DE_ASSINATURA : "gera"
  CUPOM |o--o{ COBRANCA_DE_ASSINATURA : "desconta"
  CLINICA ||--o| CONTA_DE_RECEBIMENTO : "recebe em"

  MINIJOGO ||--o{ EXERCICIO : "guia"
  CLINICA ||--o{ EXERCICIO : "cadastra"

  VINCULO_PROFISSIONAL ||--o{ HORARIO_DISPONIVEL : "atende em"
  VINCULO_PROFISSIONAL ||--o{ CONSULTA : "atende"
  VINCULO_PACIENTE ||--o{ CONSULTA : "comparece"

  VINCULO_PROFISSIONAL ||--o{ ACOMPANHAMENTO : "conduz"
  VINCULO_PACIENTE ||--o{ ACOMPANHAMENTO : "recebe"
  ACOMPANHAMENTO ||--o{ PRESCRICAO : "contém"
  EXERCICIO ||--o{ PRESCRICAO : "prescrito em"
  PRESCRICAO ||--o{ EXECUCAO : "gera"
  EXECUCAO ||--o| FEEDBACK : "recebe"
  ACOMPANHAMENTO ||--o| PAGAMENTO : "cobra"

  CONTA ||--o{ PREFERENCIA_DE_NOTIFICACAO : "configura"
```

O que muda em relação ao diagrama de classes antigo:

- **Sai:** o campo de validação por gov.br `[D:P5]`; o CPF do paciente
  `[R:IDE-Q2]`; os campos de Google Calendar `[R:AGE-Q3]`.
- **Voltou em 19/10/2026, isolada:** folha de pagamento, contracheque, lançamento,
  contrato de trabalho e rescisão `[D:V1]` (ver `modulos/folha.md`; fora do diagrama
  acima, que é o núcleo do produto).
- **Não é tabela nossa:** login e sessão pertencem ao Supabase Auth `[D:A1]`
  `[D:A9]`.
- **Muda de nome:** Tratamento vira Acompanhamento `[D:V12]`; na configuração,
  "vezes" vira séries, "tempo de ação" vira tempo de ida e "tempo de sub" vira
  tempo de volta `[R:MIN-Q5]`.
- **É novo:** `EXECUCAO`, uma linha por execução, sem a qual não há como
  calcular adesão e streak; `COBRANCA_DE_ASSINATURA` e
  `CONTA_DE_RECEBIMENTO`, que o fluxo de cobrança pede; e o fuso horário da
  clínica.
- **Deixa de ser campo guardado:** a progressão e a sequência do tratamento
  antigo, que passam a ser calculadas `[R:ENG-P2]`; e a data de retorno, que
  passa a vir da agenda `[R:AGE-Q1]`.

## 6. Regras transversais

Valem para todos os módulos.

| # | Regra | Origem |
|---|---|---|
| R1 | A identidade de quem faz a requisição vem do token, nunca de um id no corpo | `[D:A7]` |
| R2 | Papel e estado da conta são lidos do banco a cada requisição; aprovar ou bloquear vale na requisição seguinte | `[D:A3]` |
| R3 | Uma conta tem um papel só | `[D:P1]` |
| R4 | Todo vínculo exige uma aprovação. Nenhum vínculo nasce de um lado só. Vale para entrar na clínica e para receber a posse de uma clínica; o convite aceito é a aprovação de quem foi convidado. O acompanhamento não pede aceite: ele é criado para quem já está na clínica, ou espera o convite ser aceito (revisto em 22/10/2026) | `[D:V3]` `[D:CLI-L1]` `[D:ACO-L1]` `[R:CLI-Q2]` |
| R5 | Os limites do plano são aplicados pelo servidor | `[T]` `[D:A7]` |
| R6 | Toda interação reflete em tempo real para os usuários afetados, por WebSocket. O que conta como interação é a lista de eventos de cada módulo | `[T]` `[R:PLA-Q1]` |
| R7 | Informação pesquisada com frequência fica em cache no servidor | `[T]` `[D:A8]` |
| R8 | Ações de gestão dentro de uma clínica entram no histórico dela | `[D:V6]` |
| R9 | Com o modo seguro ligado, dados sensíveis de pacientes não são enviados àquele profissional | `[D:V5]` |
| R10 | Nenhuma regra de negócio mora no cliente; o cliente trata erro pelo código, não pelo texto | `[D:A7]` |
| R11 | Em toda lista, busca e paginação andam juntas: as duas no servidor quando a lista pode passar de centenas | `[D:P11]` |
| R12 | Texto visível não usa travessão, e nenhum número exibido é inventado | `[D:F5]` |
| R13 | Tudo o que nasce dentro de uma clínica só é visível a quem tem vínculo ativo nela, dentro do que o papel e as permissões permitem | `[R:SIS-P3]` |
| R14 | Regra que depende de "dia" usa o fuso horário da clínica | `[R:CLI-P5]` |
| R15 | O tratamento do paciente não para por causa do atraso da clínica: numa clínica não operante, ele continua executando o que já foi prescrito | `[R:ASS-Q4]` |
| R16 | O administrador do sistema não tem acesso a dado de saúde | `[R:S4]` |
| R17 | Só existe para o Brasil e em português | `[R:SIS-P5]` |

### Dado de saúde

`[R:S4]` `[R:SIS-P2]`

- São dados sensíveis: a observação e o nível de dificuldade dos feedbacks, o
  conteúdo das prescrições, a descrição do acompanhamento, e o próprio fato de
  uma pessoa ser paciente de uma clínica.
- Quem os vê: o paciente, o profissional do acompanhamento, e quem tem a
  permissão de acompanhamentos naquela clínica. Ninguém mais.
- Premissa de responsabilidade: sobre os dados de pacientes, a clínica decide e
  a plataforma processa em nome dela; sobre os dados de conta, quem decide é a
  plataforma. **Esta premissa orienta o produto, mas não é parecer jurídico:
  precisa ser validada por um advogado antes de o sistema receber dados reais.**
- Não há registro de quem LEU um dado no MVP. O histórico registra quem ALTEROU.

## 7. Arquitetura

```
Cliente ──login, refresh──> Supabase Auth ──emite JWT──┐
  │                                                     │
  │  REST com Authorization: Bearer                     │
  │  WebSocket para eventos em tempo real               │
  ▼                                                     │
Spring, monólito modular ──valida o JWT pelo JWKS──────┘
  ├── Postgres do Supabase, schema clinplay, versionado por Flyway
  ├── Redis: cache e distribuição de eventos entre instâncias
  ├── Supabase Storage: fotos de perfil
  ├── Porta do gateway de pagamento, com implementação simulada no MVP
  └── Push do navegador, para o lembrete diário
```

| Camada | Escolha | Origem |
|---|---|---|
| Autenticação | Supabase Auth como único provedor; o Spring só valida, nunca emite token | `[D:A1]` |
| Backend | Java 21, Spring Boot 4.1, monólito modular | `[D:A5]` |
| Banco | Postgres do Supabase, schema `clinplay` | `[D:A6]` |
| Migrações | Flyway. A V1 reproduz o schema que o Hibernate já criou; dali em diante toda tabela, FK para `auth.users` e RLS nasce em migration | `[D:A4]` `[D:A11]` |
| Cache e eventos | Redis | `[D:A8]` |
| Tempo real | STOMP sobre WebSocket | `[T]` `[R:PLA-P1]` |
| Arquivos | Supabase Storage | `[D:A10]` |
| Pagamento | Porta única, com gateway simulado no MVP | `[D:M1]` |
| Clientes | Web na primeira versão; app depois, consumindo a mesma API | `[D:S1]` |
| Frontend web | React 19, TypeScript, Vite, CSS Modules, React Compiler; sem biblioteca de animação, 3D ou gráfico | `[D:F1]` |
| Landing | No frontend do produto, carregada sob demanda; animação por código próprio e referência externa adaptada, não instalada. Ver [frontend/landing.md](frontend/landing.md) e a [identidade visual](frontend/identidade-visual.md) | `[D:F6]` `[D:F7]` |
| Marca | Paleta e logo fixas, em [marca/](marca/) | `[D:F3]` |
| Ambiente | Docker Compose com frontend, backend e Redis | `[R:PLA-P7]` |

## 8. Requisitos não funcionais

| # | Requisito | Origem |
|---|---|---|
| N1 | Interações refletem em tempo real, sem recarregar a página | `[T]` |
| N2 | Consultas frequentes são servidas de cache no servidor | `[T]` |
| N3 | Mobile primeiro: nenhuma tela é pensada só para desktop | `[D:F2]` |
| N4 | Contraste AA como piso, foco visível, alvo de toque de 44px, respeito a movimento reduzido | `[D:F2]` |
| N5 | O que não é necessário para a primeira tela não entra no pacote inicial | `[D:F2]` |
| N6 | A API serve qualquer cliente: é stateless e não depende de cookie. O app que vem depois usa a mesma API, sem mudança no servidor | `[D:A7]` `[D:S1]` |
| N7 | O que um minijogo faz é definido na spec, não só no código da web, para o app repetir o mesmo comportamento | `[D:S1]` |
| N8 | Leitura de dado acessado com frequência responde em menos de 5 segundos, e a meta de trabalho é 1 segundo | `[R:SIS-P1]` |

## 9. Convenções de trabalho

`[R:SIS-P6]` Já em uso no repositório e mantidas. O detalhe de cada uma se
fecha no plano da fase 0 (`plataforma`).

**Comandos**

```
Subir tudo:      docker compose -f docker/docker-compose.yml up --build
Backend, dev:    ./mvnw spring-boot:run
Backend, testes: ./mvnw test
Frontend, dev:   npm run dev
Frontend, build: npm run build
Frontend, lint:  npm run lint
```

**Estrutura de pastas**

```
docker/              compose e variáveis de ambiente
services/backend/    Spring; um pacote por módulo do mapa
services/frontend/   React; uma pasta por feature
spec/                esta pasta
```

**Código**

- Nomes de domínio em português, iguais aos do glossário. Se o glossário diz
  "Acompanhamento", a classe, a tabela e a rota dizem acompanhamento.
- Um módulo só fala com outro pela interface pública dele, nunca pela tabela.

**Testes**

- Teste de unidade para regra de negócio; teste de integração contra Postgres
  real para tudo que toca banco e segurança.
- Cada critério de aceite de cada módulo vira pelo menos um teste automatizado.
- O teste é escrito antes do código que o faz passar.

## 10. Limites

**Sempre**

- Mudar a spec antes de mudar o código.
- Tirar a identidade do token e ler papel e estado do banco. `[D:A7]` `[D:A3]`
- Aplicar regra de negócio e limite de plano no servidor. `[D:A7]`
- Criar e alterar tabela por migration. `[D:A4]`
- Registrar no histórico da clínica as ações de gestão. `[D:V6]`
- Listar o evento de tempo real no módulo antes de implementá-lo. `[R:PLA-Q1]`

**Perguntar antes**

- Trazer para a spec uma decisão do código ou dos documentos anteriores que não
  esteja em [decisoes.md](decisoes.md).
- Trocar um item da arquitetura aprovada ou adicionar dependência.
- Mudar o glossário, o modelo de domínio ou o mapa de módulos.
- Integrar qualquer serviço externo novo, incluindo o gateway de verdade.
- Qualquer coisa que envolva dinheiro real ou dado real de paciente.

**Nunca**

- Alterar qualquer arquivo de [marca/](marca/).
- Confiar em papel, estado ou identidade vindos do cliente. `[D:A3]`
- Exibir métrica ou número inventado. `[D:F5]`
- Versionar segredo.
- Ligar o gateway simulado num ambiente que cobre dinheiro de verdade.
- Enfraquecer ou apagar um teste para o conjunto passar.

## 11. Critérios de sucesso do sistema

O MVP está pronto quando o caminho abaixo funciona de ponta a ponta. O teste
que o percorre cita o id **SIS-J01**; cada condição do bloco seguinte tem o seu
id, e o teste que a cobre cita esse id.

1. Um profissional se cadastra, cria uma clínica e contrata um plano pela página
   de pagamento de teste; a clínica passa a ser operante.
2. Ele cadastra um exercício com vídeo, minijogo e tempos recomendados.
3. Ele cria um acompanhamento para um paciente que ainda não tem conta, com
   nome, contato, exercícios personalizados, intervalos e preço, e marca na
   agenda a próxima consulta vinculada a ele. O sistema envia o link do convite
   para o contato do paciente.
4. O paciente cria a conta pelo link; o vínculo com a clínica só existe depois
   desse aceite.
5. O paciente paga pela página de teste, e o acompanhamento começa.
6. O paciente executa um exercício com o minijogo e registra o feedback.
7. O profissional vê o feedback aparecer sem recarregar a página.
8. O paciente vê a streak mudar, e o profissional vê a adesão do acompanhamento.
9. No dia seguinte, o exercício volta a ficar disponível e o paciente recebe um
   lembrete, se optou por isso.

E quando estas condições se mantêm:

- **SIS-A01** Um exercício cujo intervalo ainda não passou não pode ser executado, nem
  chamando a API direto.
- **SIS-A02** Uma ação que estoura o limite do plano é recusada pelo servidor.
- **SIS-A03** Não existe vínculo com a clínica sem aprovação registrada (o aceite do convite
  ou a aprovação da solicitação), nem acompanhamento ativo de paciente sem esse vínculo.
- **SIS-A04** Nenhuma rota de administração devolve dado de saúde.
- **SIS-A05** Um banco criado só pelas migrações tem RLS ligada em todas as tabelas.
- **SIS-A06** Todo critério de aceite de todo módulo tem um teste automatizado que passa.
- **SIS-A07** Os arquivos de `marca/` têm o mesmo hash registrado em `marca/README.md`.

## 12. Decisões por delegação do sistema

Respondidas por mim em 10/10/2026, a pedido do Lucas. Valem até ele reclamar. As
de cada módulo estão no arquivo dele, na seção de mesmo nome.

| Id | Assunto | Decisão |
|---|---|---|
| S2 | Sem gov.br, alguém confere o registro do profissional? | Não no MVP. Registro mais conselho é único, e o administrador pode bloquear |
| S3 | Prazo entre desabilitar a conta e a exclusão | 6 meses |
| S4 | Quais dados são sensíveis e quem responde por eles | Os da seção "Dado de saúde". A clínica decide sobre os dados dos pacientes dela; a plataforma, sobre os de conta. A validar com advogado antes de dados reais |
| S5 | Profissional que também é paciente | Usa outra conta, com outro e-mail |
| SIS-P1 | Meta de tempo de resposta | Menos de 5 segundos como requisito, 1 segundo como meta |
| SIS-P2 | Registro de leitura de dado de saúde | Não existe no MVP; o histórico registra alterações |
| SIS-P3 | Escopo por clínica | Tudo o que nasce numa clínica só é visível a quem tem vínculo ativo nela |
| SIS-P4 | Checagem de limite sem ciclo de dependência | Porta definida em `plataforma`, implementada por `assinaturas` |
| SIS-P5 | Países e idiomas | Só Brasil, só português |
| SIS-P6 | Comandos, pastas, código e testes | Os da seção 9 |
