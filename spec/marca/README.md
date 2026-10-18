# Marca

**Nada nesta pasta pode ser alterado.** Os arquivos são cópias byte a byte dos
originais do repositório antigo, feitas em 10/10/2026. A paleta e a logo são as
únicas partes do visual que a reescrita herda como fixas (decisão F3 em
[../decisoes.md](../decisoes.md)).

Se um arquivo daqui precisar mudar, a mudança é um pedido explícito do Lucas, e
a tabela de hashes abaixo é atualizada no mesmo commit.

## Arquivos

| Arquivo | O que é | Origem no repositório antigo |
|---|---|---|
| `logo-clinplay.svg` | Pictograma: figura em movimento dentro de uma casa, em uma cor só (`currentColor`) | `services/frontend/src/assets/logo-clinplay.svg` |
| `favicon.svg` | Ícone da aba: o triângulo da marca dentro de um anel aberto | `services/frontend/public/favicon.svg` |
| `referencia/Logo.tsx` e `Logo.module.css` | A logo escrita, com as palavras empilhadas | `services/frontend/src/components/ui/Logo/` |
| `referencia/LogoHorizontal.tsx` e `LogoHorizontal.module.css` | A mesma logo em uma linha, em SVG | `services/frontend/src/components/ui/Logo/` |

A logo escrita ("ClinPlaY") não existe como imagem: ela é desenhada por código,
com a fonte Nunito. Por isso os arquivos de `referencia/` são a definição dela.
Eles não compilam sozinhos (dependem do ícone do triângulo e das variáveis de
cor), e servem para a reescrita reproduzir a logo com os MESMOS valores.

**Atenção 1:** `logo-clinplay.svg` não é usado por nenhuma tela do frontend
antigo. Ele está aqui porque é o único arquivo de logo em `assets/`. Se ele não
faz mais parte da marca, o Lucas decide tirá-lo.

**Atenção 2:** `favicon.svg` foi copiado para cá em 10/10/2026, sumiu da pasta
durante a mesma sessão sem causa identificada, e foi recolocado a partir do
original no mesmo dia, com o hash conferido. Se a remoção tiver sido proposital,
basta apagar o arquivo e a linha dele no bloco de conferência.

## Conferência

SHA-256 de cada arquivo. Para conferir, rode `shasum -a 256` dentro desta pasta.

```
aeb4dffaf4136cd14190727c673127dae18fc8e7fd6161379fdf082280330a1b  logo-clinplay.svg
d7b6779e7f19d55fd3f310d29f4df176b99ed5b78f0b8d25b3eae1394f7a402a  favicon.svg
66959c0964e924716201234c7791bfc90c0324dad789a5759f9c9c8fd5d78665  referencia/Logo.tsx
dc75b77f5ba563437f0ba34d47ef775a32c719b2291ba10c67f7012a54ef748a  referencia/Logo.module.css
e2f3276e87181b7e6d5cc436e407ce189fb1f27c3880138b8cffa8a8a583e103  referencia/LogoHorizontal.tsx
6b60d173a223170bd3215f737eea5f6448f568d8d09e7007071b4f4e9c3fffdf  referencia/LogoHorizontal.module.css
```

## Valores fixos da logo escrita

Copiados dos arquivos de `referencia/` e do tema do frontend antigo. Estão aqui
para ninguém precisar ler o código para achar um número.

| Elemento | Valor |
|---|---|
| Fonte | Nunito, peso 900 |
| "Clin" | Navy `#1f2b3a` no tema claro; `#eaf1f6` no tema escuro |
| "PlaY" | Degradê `linear-gradient(135deg, #59b89c 10%, #fcd34d 95%)` |
| Espaçamento entre letras | `-0.02em` em "Clin", `-0.035em` em "PlaY" |
| Triângulo | Cor `#f59e0b`, opacidade `0.3` no tema claro e `0.72` no tema escuro |
| Tamanho do triângulo | `0.6em` do corpo da fonte |
| Posição do triângulo | Canto inferior direito de "PlaY": a `95%` da largura da palavra menos `0.1em`, descendo abaixo da linha de base |
| Forma empilhada | "Clin" em cima de "PlaY", altura de linha `0.8` |
| Forma horizontal | Uma linha, caixa de `148 x 48`, corpo `34`, linha de base em `33`, as duas palavras se encontram em `x = 62` |

A posição do triângulo na forma horizontal sai da largura MEDIDA de "PlaY"
depois que a fonte carrega, não de estimativa. O motivo está comentado em
`referencia/LogoHorizontal.tsx`.

As duas formas são a mesma logo. A empilhada é assinatura e fica onde tem a
linha só para si; a horizontal fica onde a marca divide a linha com outra coisa.

## O triângulo da marca

O "Y" de ClinPlaY é um play. O triângulo é um caminho só, usado na logo, no
favicon e nos botões que começam alguma coisa. Caixa `0 0 256 512`:

```
M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z
```

## Paleta

| Cor | Tons |
|---|---|
| Verde-esmeralda | 50 `#eefaf6`, 100 `#d6f3e9`, 200 `#a9e7d3`, 300 `#6ed8b8`, 400 `#2bc492`, 500 `#16b98a`, **600 `#12a97e` (o verde da marca)**, 700 `#0e8a66`, 800 `#0c7a5b`, 900 `#075640` |
| Dourado | 100 `#fff6e9`, 200 `#fdeec0`, 300 `#ffd34d`, **400 `#fcd34d` (o dourado da marca)**, 500 `#f59e0b`, 600 `#a86707` |
| Navy | `#1f2b3a` |

O dourado é acento pontual. Como texto sobre fundo claro, só o tom 600 tem
contraste suficiente.

Os neutros, as sombras e o resto do tema não fazem parte desta pasta: eles se
decidem na spec de frontend.
