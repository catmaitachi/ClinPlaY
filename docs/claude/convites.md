# Convites, paciente sem conta e acompanhamento sem aceite

Decisões do Lucas em 22/10/2026 (spec: `CLI-L1` em `spec/modulos/clinicas.md`, `ACO-L1` em
`spec/modulos/acompanhamentos.md`, `NOT-L1` em `spec/modulos/notificacoes.md`; o registro
está em `spec/decisoes.md`). Leia antes de mexer em convite, em Pacientes, na criação do
acompanhamento ou no começo dele.

## O que mudou

1. **O paciente da clínica pode não ter conta.** `clin_pacientes.paciente_id` virou
   opcional; sem ele valem `nome`, `telefone` (só dígitos) e `email` (minúsculas), com um
   `CHECK` exigindo nome e pelo menos um contato. Agenda e acompanhamento sempre apontam
   para o `ClinPaciente`, nunca para a conta, então a demora do paciente para criar a conta
   não trava ninguém.
2. **O convite é um link com código, enviado pelo sistema** ao contato que quem convidou
   informou. O envio é do serviço genérico de mensagens (`modules/mensagens`), que manda
   por e-mail e WhatsApp. O convite não tem envio próprio.
3. **O paciente não aceita mais o acompanhamento.** O profissional cria já com os
   exercícios. Com conta: começa na hora ou espera o pagamento. Sem conta:
   `AGUARDANDO_PACIENTE` até o convite ser aceito.
4. **A cobrança nasce no "Pagar"**, não na criação (PAG-A11): `POST
   /api/acompanhamentos/{id}/pagamento`. Os 7 dias contam de `aguardando_desde`.

## Backend

- **Migration `V10__paciente_sem_conta_e_convite.sql`.** Abre o paciente sem conta, com
  índices únicos parciais por `(clinica_id, telefone)` e `(clinica_id, email)` entre os sem
  conta (o serviço reaproveita antes de criar; o índice segura a corrida). As consultas
  marcadas "sem cadastro" viram pacientes sem conta (a chave é o telefone ou, sem ele, o
  e-mail) e as colunas `paciente_nome/telefone/email` saem de `consultas`. O convite ganha
  `clin_paciente_id`, `nome`, `telefone`, `enviado_em`, `envio`, `aceito_em` e
  `aceito_por_id`. Os `PROPOSTO` andam (com preço, `AGUARDANDO_PAGAMENTO`; sem, `ATIVO`
  hoje, com as prescrições começando hoje).
- **`PacientesDaClinica`** (`clinicas/services`): `conferir` (nome e contato, com as
  mesmas mensagens nas chaves `paciente` e `contato`), `semConta` (reaproveita pelo
  telefone ou e-mail, CLI-A16) e `editarContato`. A agenda e o acompanhamento usam os dois
  primeiros; ninguém mais valida contato.
- **`ConviteService`.** `convidar` (tela de Pacientes e de Profissionais), `convidarPaciente`
  (devolve o pendente se houver: o mesmo link), `convidarPacienteDaClinica` ("Convidar" ou
  "Reenviar": renova o prazo e publica de novo), `pagina` (pública, sem os títulos dos
  acompanhamentos para quem não tem sessão de paciente, porque título de tratamento é dado
  de saúde) e `aceitar`.
- **O envio sai depois do commit, em segundo plano.** O serviço publica `ConviteCriado`;
  `EnvioDeConvites` (`@Async @TransactionalEventListener`) chama
  `Mensageiro.enviarConvite` e grava `enviado_em` e o resumo em `envio`. Falha não desfaz
  nada (CLI-A19), e a tela oferece "Reenviar" e "Copiar link". Sem canal configurado, o
  `MensageiroPelosCanais` só escreve no log e o convite fica "não saiu" (os canais estão em
  `mensagens.md`). `@EnableAsync` está no `ApiApplication`.
- **Aceitar** confere situação (410 se venceu ou já foi usado) e papel (403
  `CONVITE_DE_OUTRO_TIPO`, CLI-A18). Paciente: `Vinculador.ligarPaciente` liga a conta ao
  registro sem conta, ou, se a conta já é paciente da clínica, **funde**: publica
  `PacientesFundidos`, e `ConviteNoAcompanhamento` e `FusaoDePacientesNaAgenda` movem
  acompanhamentos e consultas por `UPDATE` nativo antes de o registro sem conta ser apagado
  (a cascata do banco levaria tudo junto). O convite passa a apontar para a ficha que ficou
  ANTES do apagamento chegar ao banco. Depois, `ConviteAceito` faz os
  `AGUARDANDO_PACIENTE` andarem pela mesma regra de quem tem conta
  (`Acompanhamento.comecarOuEsperar`).
- **Criar o acompanhamento** (`AcompanhamentoService.criar`, `POST
  /api/clinicas/{id}/acompanhamentos`): `{pacienteVinculoId | novoPaciente, titulo, preco?,
  prescricoes[]}` numa transação; um exercício inválido ou repetido volta na chave
  `prescricoes.N` e nada é gravado (ACO-A18). A resposta diz a situação e, sem conta, o
  convite. `aceitar`/`recusar` saíram.
- **Editável**: `AGUARDANDO_PACIENTE`, `AGUARDANDO_PAGAMENTO` e `ATIVO`. "Finalizar" o que
  ainda espera é cancelar (com cobrança aberta, 409).
- **Expiração**: o `ExpiradorDeCobrancas` também cancela quem espera o pagamento há mais
  de 7 dias sem cobrança aberta (`PagamentoService.cancelarEsperaVencida`).
- **Leitura**: `Leitor.nomeDe/avatarDe(ClinPaciente)` dão o nome com o modo seguro e sem
  foto para quem não tem conta; `ClinPaciente.ehDaConta(usuarioId)` é a checagem de dono
  que aceita o nulo. `PessoaResumo.id` do paciente vem nulo sem conta.

Testes: `AreaClinicaIT` (`convite`, `conviteDoAcompanhamento`, `fusaoDeFichas`,
`criarComExercicios`), `AgendaIT.semCadastro`, `PagamentosIT`. Os ITs são `@Transactional`:
o commit não acontece, então o envio não roda neles (e o convite aparece "NAO_ENVIADO").

## Frontend

- **`features/convites`**: tipos, API, `envio.ts` (o texto do estado do envio, testado; o
  telefone sai com espaço e hífen inquebráveis), `pendente.ts` e os componentes:
  - `CelulaDoConvite`: o convite de quem não tem conta, com o estado do envio,
    "Reenviar"/"Convidar" e "Copiar link". No acompanhamento que espera e na ficha.
  - `CamposDoContato`: nome, WhatsApp e e-mail juntos (o link vai para os dois). No
    "Convidar", no novo acompanhamento e no "Editar contato".
  - `ConvitePage` (`/convite/:codigo`, dentro do `AuthShell` e fora do `ProtectedRoute`).
- **Convite que sobrevive ao cadastro.** A página guarda o código (`localStorage`, porque a
  volta de provedor social recarrega). Todo cadastro e login termina em `/dashboard`; o
  `ProtectedRoute`, com conta pronta e ativa, desvia para `/convite/:codigo`, e a página
  aceita sozinha quando o código guardado é o dela. Convite vencido ou usado é esquecido.
- **Novo acompanhamento em dois passos** (`NovoAcompanhamento`): quem e o quê (a
  `BuscaDePaciente` da agenda, com a opção "paciente novo" e os `CamposDoContato`), depois
  os exercícios (o `FormularioDePrescricao` no modo `rascunho`, que devolve o exercício à
  lista sem ir ao servidor; a janela fica larga, com o celular ao lado, só enquanto ele está
  aberto). A nota do segundo passo diz o que acontece ao criar.
- **Pacientes**: chip "Sem conta" / "Convite enviado" / "Convite venceu" e filtro "Conta";
  na ficha, a `CelulaDoConvite` em cima e "Editar contato" na cabeça.
- **Agenda**: a consulta sempre tem `vinculoId`; `semConta` põe a etiqueta e o "Convidar"
  opcional no detalhe (AGE-L1 revista).
- **Pagamento**: `PagamentoDoPaciente` mostra "Falta pagar" e cria a cobrança no "Pagar";
  `PagamentoNoPainel` explica a espera e já oferece "Recebi por fora".

## Demo

O paciente sem conta é uma `Pessoa` com `semConta: true`, com vínculo na clínica. Aceitar
o convite troca o `pacienteId` dos acompanhamentos dele pela conta da sessão e, se ela já
tinha vínculo, move as consultas e apaga o vínculo sem conta (a fusão). Na semente: Paula
(com o acompanhamento "Dor no ombro direito" esperando e o convite `paula-demo` enviado),
Caio e Renata (só consultas). Abra `/convite/paula-demo?demo=paciente` para aceitar como a
Marina. O "Fortalecimento do quadril" da Marina espera o pagamento desde ontem.
