---
version: 1
slug: "iniciopacientepage-iniciopacientepage-tsx-20a1a2ca"
primary_target: "services/frontend/src/features/acompanhamentos/pages/InicioPacientePage/InicioPacientePage.tsx"
related_targets: []
---

Escopo: início do paciente (rota /dashboard para PACIENTE), no produto e na demonstração. Modo: operate.
Público: paciente com acompanhamentos em uma ou mais clínicas; tarefa: fazer os exercícios liberados hoje e saber se está em dia.
Restrições: identidade visual da landing (spec/frontend/identidade-visual.md); a tela só exibe o que o servidor decidiu.

## Direction contract

THESIS: A streak vira uma semana que se vê, e o que fazer hoje mora logo abaixo dela. Recusa o painel de cartões de métrica do mesmo tamanho.

OWN-WORLD: fundo --cp-bg; faixa da semana em poço com sete discos: feito é verde cheio com marca, neutro é anel vazio, perdeu é traço apagado, hoje tem anel dourado. Chama dourada com o número em Nunito 800. Exercícios em placas de relevo com fio; a tecla 3D verde "Fazer agora" só no exercício da vez. Barras até a consulta em poço, preenchimento verde e marca navy de hoje. Inter no texto, ícones Material.

STORY: num olhar, quantos dias seguidos, o que falta hoje e se está em dia em cada clínica; o toque é "Fazer agora".

FIRST VIEWPORT: celular 390: cabeçalho do app; cumprimento curto; semana com streak e recorde; "Para hoje" com o primeiro exercício em destaque (nome, clínica, minijogo, séries e repetições, tecla) e os demais em linhas; cartões de acompanhamento abaixo da dobra. Desktop: semana e hoje numa coluna larga, acompanhamentos ao lado.

FORM: Semana viva, posição 3 da lista ordenada, seed 19b95b76. Raise do quadro de embarque: exercício que muda de estado reordena no lugar e fica marcado até ser notado.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
