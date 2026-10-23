---
version: 1
slug: "iniciopacientepage-iniciopacientepage-tsx-20a1a2ca"
primary_target: "services/frontend/src/features/acompanhamentos/pages/InicioPacientePage/InicioPacientePage.tsx"
related_targets: ["services/frontend/src/features/acompanhamentos/pages/AcompanhamentoPage/AcompanhamentoPage.tsx","services/frontend/src/features/acompanhamentos/pages/ExecucaoPage/ExecucaoPage.tsx","services/frontend/src/features/acompanhamentos/pages/FeedbackPage/FeedbackPage.tsx","services/frontend/src/features/agenda/pages/MinhasConsultasPage/MinhasConsultasPage.tsx","services/frontend/src/routes/AppLayout.tsx"]
---

Escopo: o fluxo inteiro do paciente (início em /dashboard, tratamento, exercício, feedback, consultas e a barra de navegação), no produto e na demonstração. Modo: operate, com o pedido do dono (22/10/2026) de apelo visual de landing para a gamificação.
Público: paciente, muitas vezes com mais idade, em uma ou mais clínicas; tarefa: fazer os exercícios liberados hoje, dizer como foi e saber se está em dia.
Restrições: mundo da marca fixo (esmeralda, navy, dourado, tecla 3D, Nunito, Material Symbols); mobile first; uma coluna centrada também no computador; muito respiro, letra e alvos grandes; a tela só exibe o que o servidor decidiu.

## Direction contract

THESIS: A semana vira uma cartela de carimbos, como o cartão de fidelidade da padaria, e cada exercício feito carimba o dia. Recusa o painel de cartões de métrica e a lista de tarefas cinza.

OWN-WORLD: topo em faixa verde da landing (verde-800 a 900, base em onda), texto claro; a cartela é um cartão branco flat sobre o verde, com sete casas redondas: feito é carimbo verde de borda dupla, levemente torto, com o check; folga é casa vazia; perdeu é casa tracejada; hoje tem o anel dourado (o único dourado). Cartões brancos flat com sombra de flutuação para o que se lê; tecla 3D verde larga para a ação; linhas grandes em relevo para o que se toca. Barra fixa embaixo com três destinos (Início, Consultas, Perfil), ícone e nome. Nunito 800 nos títulos, Inter no texto, um degrau acima do painel.

STORY: num olhar, quantos dias seguidos e o que fazer agora; o toque é Começar. Depois do feedback, de volta ao início, o carimbo cai na casa de hoje.

FIRST VIEWPORT: celular 390: marca e retrato; faixa verde com "Olá, Marina" e a cartela (chama, número, recorde, sete casas); cruzando a onda, o cartão branco do exercício de agora (nome grande, clínica, três dados com ícone, tecla Começar na largura toda); embaixo, "Também hoje" em linhas grandes; barra fixa no pé. Computador: a mesma coluna, mais larga e centrada.

FORM: Cartela de carimbos, posição 3 da lista ordenada, seed 496331c0. Gesto assinatura: o carimbo que cai na casa de hoje (escala e giro curtos, troca por texto com menos movimento).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
