# motionsites · Celestial Renewal
url: https://motionsites.ai/?prompt=celestial-renewal · visto em: 2026-10-01 · viewports: 1440
origem: prompt-livre (lido inteiro pelo botão de copiar; 7,3 mil caracteres)

## Roteiro temporal
| Momento | O que acontece | Evidência |
|---|---|---|
| 0 s | hero de tela cheia: vídeo de planeta em loop, véu escuro de 20%, título em serifa centrado | [origem] |
| 0 s | navbar fixa em vidro com borda feita por gradiente sob máscara | [origem] |
| primeiro scroll | segunda seção em degradê de azul-noite a azul-claro | [origem] |
| meio/fim | camadas (imagem, texto) andam em velocidades diferentes: de +120px a -160px conforme o progresso da seção na janela, suavizado por lerp num requestAnimationFrame | [origem] |
Ritmo: duas cenas só; a segunda existe para a profundidade.

## Camadas
| Camada | Aparência | Mecanismo | Princípio |
|---|---|---|---|
| Rolagem | camadas em profundidade | progresso 0..1 = posição da seção na janela; cada camada multiplica por um fator | velocidades diferentes criam distância sem 3D |
| Tipografia | Instrument Serif + Inter | | serifa em título grande dá gravidade a um produto de cuidado |
| Material | vidro com borda em gradiente | máscara content-box | |

## Origem
- stack pedida: React + Vite + Tailwind, TypeScript; sem biblioteca de animação.
- intenção: marca de bem-estar de luxo, calma.
- não medido: o site pronto não é servido, só o vídeo de preview.

## Para o projeto
- levaria: profundidade por camadas, trocando o laço rAF por `animation-timeline: scroll()` (prioridade desempenho).
- deixaria: vídeo de fundo e a paleta noturna.
