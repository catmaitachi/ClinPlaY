# Notificações: as preferências de lembrete (RF06)

A spec é `spec/modulos/notificacoes.md`, e o plano é
`docs/superpowers/plans/2026-10-17-11-notificacoes.md`. O serviço de mensagens por e-mail
e WhatsApp é outro assunto e mora em `docs/claude/mensagens.md`.

## O que existe (18/11/2026)

O RF06 da lista da disciplina ("o usuário deve gerenciar notificações em cada clínica") é a
NOT-03 da spec, com as decisões NOT-P1 e NOT-P2. Entrou a parte das preferências da tarefa 1
do plano; **o envio não existe ainda** (tarefas 2 a 4: quem tem exercício hoje, o agendador,
o service worker e as inscrições de push).

- **Duas camadas.** A geral, da conta: lembretes ligados ou não, o horário (padrão 9h,
  NOT-Q3) e o fuso do aparelho. A de cada clínica: ligada ou não. O padrão é desligado nas
  duas (NOT-P1), e a ausência de linha É o padrão: nada nasce no banco sem o paciente
  escolher. Com a geral desligada nada sai; ligada, a da clínica decide (NOT-P2). Desligar a
  geral guarda a escolha de cada clínica para quando ela voltar.
- **`GET/PUT /api/me/notificacoes`** (`modules/notificacoes`, `LembretesController`):
  `{ligados, horario, fuso, clinicas: [{clinicaId, nome, ligados}]}`. O `nome` não está no
  plano e entrou porque o paciente não tem outra rota que liste as clínicas dele com nome.
  No `PUT`, campo ausente fica como está, e só as clínicas enviadas mudam. Ligar sem
  horário grava 09:00 na linha, para o envio não ter de adivinhar.
- **Só o paciente** (NOT-Q4): o profissional recebe 403 `LEMBRETES_DO_PACIENTE`, e o perfil
  dele não mostra a seção.
- **As clínicas são as do vínculo ativo** do paciente. Escolher outra é erro no campo
  `clinicas`; horário fora de 00:00 a 23:59 e fuso que o `ZoneId` não reconhece também.
  A escolha de uma clínica de que ele saiu fica guardada, mas não aparece.
- **V14** (`preferencias_de_notificacao`): uma linha geral (`clinica_id` nulo) e uma por
  clínica, únicas por conta (índice com `coalesce`), `on delete cascade` para a conta e
  para a clínica, horário e fuso só na geral (CHECK), RLS forçada e sem acesso para `anon`
  e `authenticated`. O `ultimo_envio_em` e a tabela `inscricoes_push` do plano ficam para a
  tarefa do envio, que é quem os usa.

## A tela

`features/notificacoes/components/SecaoDeLembretes`, no perfil do paciente, logo depois das
Preferências. Como elas, vale no toque, sem "Salvar": a chave geral (`Interruptor`), o
horário (`<input type="time">`, grava ao sair do campo ou no Enter, para não enviar a cada
dígito) e uma chave por clínica, travadas enquanto a geral está desligada. Cada envio leva o
fuso do aparelho (`fusoDoAparelho`), que é o que faz o horário valer no lugar onde a pessoa
está (Review Focus 2 do plano).

**A tela não pede permissão de notificação ao navegador.** Sem o push, a permissão não
serviria para nada, e a NOT-A09 manda pedir só quando ligar servir para algo. A seção diz,
num `Callout` de informação, que o envio pelo navegador ainda não está ligado e que as
escolhas ficam guardadas. Quando o push entrar (tarefa 4), o pedido de permissão vai no
clique de ligar a geral, e esse aviso sai.

## Testes

`PreferenciasDeLembreteIT` (padrão desligado e 9h, só o paciente, geral e por clínica,
validações sem gravar nada), `horario.test.ts` (as pontas do dia) e `servidor.test.ts`,
"RF06" (a demo responde as mesmas rotas com as mesmas regras).
