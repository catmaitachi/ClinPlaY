# Agenda

Parte do `CLAUDE.md` da raiz. A spec é `spec/modulos/agenda.md` (decisões AGE-L1 a
AGE-L6, do Lucas, 21/10/2026). Até essa data a agenda era "a próxima consulta de
cada acompanhamento ativo"; desde então ela é um módulo à parte, e o
acompanhamento depende dela, não o contrário.

### O modelo

- **A consulta existe por si.** Tem clínica, profissional (`clin_profissional_id`)
  e um paciente obrigatório, que é sempre um paciente da clínica (`clin_paciente_id`,
  NOT NULL desde a V10). Revisto em 22/10/2026 (CLI-L1): quem é marcado "sem cadastro"
  vira paciente da clínica sem conta (`PacientesDaClinica.semConta`, que reaproveita o
  mesmo telefone ou e-mail), aparece na busca e em Pacientes, e o detalhe da consulta
  oferece "Convidar" (opcional). Ver `docs/claude/convites.md`. Telefone vai ao banco só
  com os números.
- **O acompanhamento é opcional** (`acompanhamento_id` nulo, `ON DELETE SET NULL`).
  Só um acompanhamento ATIVO do mesmo paciente na clínica, de qualquer profissional
  (AGE-A05). A "próxima consulta" de um acompanhamento é a próxima não cancelada
  vinculada a ele, de hoje em diante (`agenda.publico.ConsultasDoAcompanhamento`, a
  porta que `LeituraDeAcompanhamentos` usa). Marcar pela tela do acompanhamento
  manda só `acompanhamentoId`: o servidor tira o paciente dele.
- **Situações**: MARCADA, CONFIRMADA, CANCELADA, como texto e sem `CHECK` (realizada
  e falta virão, AGE-L6). Remarcar volta para MARCADA e apaga a confirmação
  (AGE-A11). Consulta que já começou não se remarca nem se cancela.
- **Duração por consulta** (`duracao_min`, de 5 a 480). Sem duração no pedido, vem
  da faixa de atendimento em que a hora cai; fora de faixa, 60 minutos. As linhas
  que existiam antes da V9 ficaram com 50, a duração fixa de antes.
- **Sobreposição** é conferida no serviço, por profissional (a pessoa, em qualquer
  clínica), com a duração de cada uma e ignorando canceladas (AGE-A01). Não há
  exclusão por intervalo no banco: o `btree_gist` do plano 07 ficou de fora.
- **Faixas de atendimento** (`horarios_de_atendimento`): dia da semana ISO (1 =
  segunda), começo, fim e duração, por vínculo. Salvar troca a semana inteira; o
  erro de uma faixa volta como `faixas.N`, na ordem em que a tela enviou.

### Permissões

- Quem marca é o profissional. Com a permissão AGENDA, escolhe outro profissional
  ativo da clínica, vê "Da equipe" e remarca ou cancela a consulta de qualquer um
  (AGE-A04). Para quem não é da equipe (o paciente inclusive), a clínica responde
  404, como em todo o painel (AGE-A03).
- O paciente vê as próprias consultas de todas as clínicas (`GET /api/me/consultas`),
  **confirma** só entre 24 horas antes e o início, e só a MARCADA (AGE-A09,
  `FORA_DA_JANELA`), e **cancela** até o início (AGE-A10). O servidor manda
  `podeConfirmar`, `podeCancelar` e `confirmaAPartirDe`; a tela só lê.

### Rotas

Backend em `modules/agenda/controllers/AgendaController.java`, as mesmas na demo:

| Rota | O quê |
|---|---|
| `GET /api/clinicas/{id}/agenda/consultas?de=&ate=&escopo=minhas\|equipe` | O intervalo (até 62 dias), canceladas inclusive |
| `POST /api/clinicas/{id}/agenda/consultas` | Marcar |
| `PUT /api/consultas/{id}` · `POST /api/consultas/{id}/cancelar` | Remarcar, cancelar |
| `GET /api/clinicas/{id}/agenda/pacientes` | Pacientes ativos e os acompanhamentos ativos de cada um |
| `GET /api/clinicas/{id}/agenda/profissionais` | Ela mesma (`eu`) e, com AGENDA, a equipe |
| `GET\|PUT /api/clinicas/{id}/agenda/horarios[?profissional=]` | Faixas |
| `GET /api/me/consultas` · `POST /api/me/consultas/{id}/confirmar\|cancelar` | O paciente |

`PUT /api/acompanhamentos/{id}/consulta` saiu. O painel continua mandando
`minhaAgenda`, `agendaDaEquipe` e `consultasDeHoje`, agora com a `Consulta` nova e
só as que ocupam horário nos próximos 90 dias; a tela da Agenda pede o mês dela à
parte, com o passado.

### As telas (`features/agenda/`)

- **`AgendaPage`** (rota `/clinicas/:id/agenda`): na barra da aba, "Horários" e
  "Marcar" (pílulas, que o console encolhe para o ícone). O calendário e o eixo do
  dia vieram de `features/clinicas` sem mudar de desenho; as canceladas ficam fora
  deles. Tocar numa consulta abre `DetalheDaConsulta`. O dia livre oferece "Marcar
  neste dia" (antes mandava para Acompanhamentos).
- **`FormularioDeConsulta`**: o único formulário de consulta. Modos `nova` (com
  `fixo` quando vem do acompanhamento ou da linha de Tratamentos) e `remarcar`. Em
  cima, quem: a busca, o contato do sem cadastro (`Segmentado` Telefone/E-mail, com
  máscara de telefone e foco automático), o tratamento (só se o paciente tem algum
  ativo; com um só, já vem escolhido) e o profissional (só com mais de um na lista).
  Embaixo, quando: `EscolhaNaAgenda` com hora e duração na lateral. A duração vazia
  é "a da faixa" (ou "a mesma de antes" ao remarcar) e só vai ao servidor quando a
  pessoa escolhe outra. Fora das faixas, um `Callout` de aviso: avisa, não impede.
- **`BuscaDePaciente`**: combobox ARIA 1.2 (foco no campo, setas, Enter, Esc que
  não fecha a janela em volta, `aria-activedescendant`). A lista entra no fluxo,
  como um poço logo abaixo do campo, e não por cima: dentro do `Dialogo` uma camada
  solta seria cortada. A última opção é sempre "Marcar “termo” sem cadastro", a
  partir de 2 letras e quando o termo não é exatamente o nome de alguém
  (`busca.ts`, testada). Escolhido, o campo vira uma linha com "Trocar".
- **`DetalheDaConsulta`**: janela estreita com o quando em destaque e uma ficha de
  linhas (paciente com a etiqueta "Sem cadastro", telefone e e-mail como links,
  tratamento, profissional). "Cancelar consulta" pede confirmação com a tecla de
  perigo; "Remarcar" troca o conteúdo da janela pelo formulário.
- **`HorariosDeAtendimento`**: a semana numa janela larga, um dia por linha (o nome
  numa coluna de 8rem), cada faixa uma pílula em relevo com as horas em poço, a
  duração e o "tirar"; "Adicionar faixa" continua de onde a última do dia parou.
- **`ConsultaDoPaciente`** e **`MinhasConsultasPage`** (rota `/consultas`, dentro
  do `AuthShell`): no início do paciente, a próxima consulta mora acima dos
  acompanhamentos, com "Ver todas". Nas 24 horas antes, "Confirmar presença" é a
  tecla verde; antes disso a tela diz a partir de quando, em texto (um botão
  desligado não explica nada ao leitor de tela). Cancelar é link, com janela de
  confirmação.
- No celular, o mês e o "Hoje" da `EscolhaNaAgenda` não cabem numa linha dentro da
  janela: uma container query manda o "Hoje" para a linha de baixo.

### Fora desta versão

Realizada e falta (AGE-L6), lembrete de consulta, Google Calendar, o histórico da
clínica registrando mudanças na agenda de outro profissional (AGE-P1) e o tempo
real (a tela relê depois de cada ação).
