# opal · home (via galerias godly/lapaninja)
url: https://opalapp.com · visto em: 2026-10-01 · viewports: 1440
origem: nenhuma (site real, sem prompt nem código público)

## Roteiro temporal
| Momento | O que acontece | Evidência |
|---|---|---|
| 0 s | vídeo em tela cheia (caverna escura com abertura de luz no alto), título branco centrado por cima, sem animação CSS de entrada | [medido] getAnimations vazio; video 10 s loop autoplay |
| primeiro scroll | o hero sai e entra um bloco de vídeo; a pílula de navegação segue fixa | [visto] |
| meio (y=1400) | parágrafo grande em que as palavras passam de cinza apagado a branco conforme a rolagem | [visto] no quadro; ScrollTrigger carregado [medido] |
| fim | painéis sticky dentro de pais altos (762 px em pai de 3077 px, 440 em 2637): cenas que ficam enquanto o conteúdo troca | [medido] |
Ritmo: lento e escuro; um único chip (contador) fica fixo no rodapé da janela a página inteira [visto].

## Camadas
| Camada | Aparência | Mecanismo | Princípio |
|---|---|---|---|
| Cena de abertura | caverna preta, luz azulada | `<video>` loop em tela cheia | a luz vem de UM ponto e o título fica no caminho dela: o olho não tem para onde ir |
| Tipografia | system-ui 88px/700, -0.88px, entrelinha 1.1; h2 64px/600 | texto HTML sobre vídeo | escala grande e peso alto dispensam cor |
| Rolagem | parágrafo que acende | gsap + ScrollTrigger (1 trigger de 1361 px) | ler vira avançar: a rolagem É o ritmo de leitura |
| Rolagem | cenas fixas | `position: sticky` com pai 3 a 6 vezes mais alto | a cena fica, o assunto muda: sem corte |
| Cor e luz | fundo rgb(4,4,4), texto branco a 80% | | |

## Medições
- bibliotecas: gsap, ScrollTrigger. Sem canvas. 4 vídeos.
- 5 elementos sticky; altura total 15647 px.

## Para o projeto
- levaria: texto que acende com a rolagem e cenas sticky (prioridade impacto), refeitos com `animation-timeline: view()` em CSS puro (prioridade desempenho).
- deixaria: o vídeo (peso, e nenhuma mídia real do produto existe) e o gsap (restrição).
- custo: zero dependência; a luz vira shader próprio no contrato do LavaLamp.
- compatível: sim, usa a paleta; o tema claro precisa de versão própria da luz.
