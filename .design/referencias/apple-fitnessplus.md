# apple · fitness+ (via awwwards/lapaninja)
url: https://www.apple.com/apple-fitness-plus/ · visto em: 2026-10-01 · viewports: 1440
origem: nenhuma

## Roteiro temporal
| Momento | O que acontece | Evidência |
|---|---|---|
| 0 s | faixa de aviso cai do topo (`ribbon-drop` 800 ms linear) | [medido] |
| primeiro scroll | barra local de 52 px gruda no topo com o CTA verde-limão; fica a página inteira (sticky 52 em pai de 14560) | [medido] |
| meio (y=2600) | título de seção centrado e cartões grandes arredondados em fundo cinza, com vídeo em loop dentro | [visto]; 5 vídeos, 3 em loop [medido] |
| fim | bloco sticky de 563 px em pai de 1179 | [medido] |
Ritmo: seções longas e calmas; o que tem energia é o vídeo dentro do cartão, não a página.

## Camadas
| Camada | Aparência | Mecanismo | Princípio |
|---|---|---|---|
| Rolagem | animações presas à rolagem | 2 regras CSS com animation-timeline/view-timeline nativas, sem biblioteca | rolagem nativa em produção: o compositor faz o trabalho |
| Estrutura | barra local com um CTA só | sticky | a ação principal nunca sai da tela |
| Tipografia | SF Pro Display 600/700 | | |
| Cor | branco, cinza de cartão, um acento verde-limão | | um acento por tela |

## Para o projeto
- levaria: timelines de rolagem nativas como mecanismo de TODAS as direções (prioridade desempenho), e a barra com fase/CTA sempre visível.
- deixaria: os vídeos (não há mídia real).
- custo: zero. Firefox ainda sem animation-timeline por padrão: o estado final tem de ser o estado sem animação.
