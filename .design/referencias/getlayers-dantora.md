# getlayers · Dantora
url: https://www.getlayers.ai/layer/dantora · visto em: 2026-10-01 · viewports: 1440
origem: prompt-pago (Premium). Lido: só a descrição pública e as etiquetas (threejs, nextjs). Prompt e código não lidos.

## Roteiro temporal
| Momento | O que acontece | Evidência |
|---|---|---|
| 0 s | fundo claro esverdeado; uma dupla hélice de partículas verdes ocupa a metade direita, soltando plumas como tinta na água | [visto] vídeo de preview + [origem] descrição |
| 0 s | à esquerda: rótulo miúdo, título em sans leve de duas linhas, parágrafo curto; embaixo, um fio, linha de confiança, dois botões em pílula (verde-escuro e amarelo-pálido) e, à direita, chips de serviço | [visto] |
| cursor | as partículas se abrem onde o ponteiro passa; fotos deixam rastro atrás dele | [origem] descrição; não visto |
| rolagem | um trilho de serviços corre de lado conforme a rolagem; cada bloco sobe por cima do anterior | [origem] descrição; não visto |
Ritmo: a cena nunca para (a forma "nunca para de soltar plumas"), e o texto é calmo e pequeno. Quem se mexe é o fundo; quem fala é a tipografia.

## Camadas
| Camada | Aparência | Mecanismo | Princípio |
|---|---|---|---|
| Cena | hélice de DNA em pontos verdes e lima | partículas em three.js levadas por um campo de ruído que evolui | uma forma reconhecível feita de matéria solta: lê como coisa viva, não como ilustração |
| Cursor | a tinta se afasta | repulsão em torno do ponteiro | a cena responde, então a pessoa mexe de novo |
| Estrutura | texto à esquerda, forma à direita, base com fio | hero em três faixas (nav, meio, base) | a base ancorada (botões e chips) deixa o meio respirar |
| Tipografia | sans leve, ~56px, peso ~500 | | peso baixo em tamanho alto é calma clínica sem frieza |
| Rolagem | trilho lateral; blocos empilhados | (não medido) | a rolagem vertical vira deslocamento lateral: muda o eixo sem mudar o gesto |
| Cor | fundo quase branco esverdeado, verde-escuro, lima, amarelo-pálido | | paleta vizinha da do ClinPlaY |

## Medições
- nenhuma: o site pronto não é servido, só um vídeo em loop do hero. Tudo acima é [visto] ou descrição pública.

## Para o projeto
- levaria: forma reconhecível feita de partículas num campo de ruído, que se abre ao cursor (impacto; tom imersivo) e trilho lateral por rolagem. Como só há [visto] e descrição, o mecanismo foi REIMPLEMENTADO do zero e conferido na própria demo, não deduzido do original.
- deixaria: three.js (restrição: WebGL puro), as fotos no rastro do ponteiro (não há fotos do produto), a hélice (é de genética; aqui a forma é a da marca e do produto).
- custo: shader/canvas próprio no contrato do LavaLamp; no celular, menos partículas e sem cursor.
- compatível: sim, e muito: a paleta é vizinha.
- sem ler: o prompt e o código-fonte inteiros.
