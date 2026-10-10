# family · home (via godly)
url: https://family.co · visto em: 2026-10-01 · viewports: 1440
origem: nenhuma

## Roteiro temporal
| Momento | O que acontece | Evidência |
|---|---|---|
| 0 s | título centrado, cercado por dezenas de figurinhas e personagens espalhados dos dois lados | [visto] |
| 0 s | 44 animações `background-position` 100% -> -100% em 1200 ms linear (brilho que varre os esqueletos/figuras) e 2 marquees de 120 s | [medido] |
| meio (y=4500) | blocos alternados (aparelho de um lado, texto do outro); 13 transições de transform de 1000 ms em cubic-bezier(0.19, 1, 0.22, 1) | [medido] |
| fim | personagem grande ilustrado por seção, rótulo colorido por assunto | [visto] |
Ritmo: tudo assenta devagar (expo-out de 1 s); nada pisca.

## Camadas
| Camada | Aparência | Mecanismo | Princípio |
|---|---|---|---|
| Cena de abertura | figurinhas coloridas em volta do título | SVG/imagens posicionadas, sem canvas, sem biblioteca | o título é o único ponto parado num campo que se mexe: o centro ganha por contraste |
| Tipografia | fonte própria "Family" 68px/500, -1.36px, entrelinha 1.1; corpo Inter 14px | | display arredondado e meio peso: amigável sem ser infantil |
| Movimento | assentar suave | transform 1000 ms cubic-bezier(0.19,1,0.22,1) | saída longa lê como objeto com massa |
| Cor | fundo branco, uma cor por assunto | | |

## Medições
- sem gsap/three/lottie; 0 canvas; 0 vídeo; 94 SVGs; 2 sticky.

## Para o projeto
- levaria: campo de figurinhas em volta de um título parado, e a curva expo-out (tom lúdico, não infantil; prioridade personalidade).
- deixaria: os personagens ilustrados (o projeto não tem ilustrador; viram formas geométricas da marca: play, alvo, estrela).
- custo: zero; CSS puro.
- compatível: sim; é a direção que mantém a tecla 3D.
