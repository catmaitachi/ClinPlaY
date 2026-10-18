# Frontend: identidade visual

Estado: fechada em 17/10/2026, a partir da landing aprovada. `[D:F8]` `[D:F9]`

Vale para toda tela do produto, pública ou logada. A [F3](../decisoes.md) fixou
a paleta e a logo e deixou para esta spec o neumorfismo, a tecla 3D e a
tipografia. O detalhe de implementação (tokens, valores medidos, armadilhas já
pisadas) mora em `docs/claude/design-system.md`; aqui fica o que é requisito.

## Direção

`[D:F8]` Profissional mesclado com gamificação: a seriedade de um produto de
saúde para clínica, com o jogo aparecendo em detalhes (a tecla 3D, o play da
marca, o gradiente que anda, as entradas com movimento), nunca como enfeite que
disputa a leitura.

- **Minimalista.** Cada peça justifica o lugar. Fundo limpo, um assunto por
  seção, nada de mancha, textura ou efeito de fundo só para preencher.
- **Pouco texto.** Frase curta, sem repetir no parágrafo o que a lista ou o
  título já dizem.
- **Ícones para indicar.** Item de lista, ação e estado levam ícone; ícone sem
  função, não.
- **Respiro.** Espaçamento generoso entre seções e entre blocos.

## Tipografia

`[D:F9]`

- **Inter** no texto e **Nunito** nos títulos e na marca. A Nunito da marca é
  fixa (ver [../marca/README.md](../marca/README.md)) e não muda com o texto.
- Uma escala só para o site inteiro, a da landing: cerca de um degrau abaixo da
  escala anterior do app, com o título maior em 3,15rem.
- Tudo em `rem`. A preferência de tamanho de fonte da conta continua valendo, e
  é ela, e não um piso fixo, que atende quem precisa de letra maior.

## Material por função

`[D:F8]` O estilo de cada peça vem do papel dela, não de gosto.

| Papel | Material |
|---|---|
| Ação principal | Tecla 3D: espessura sólida embaixo, sem sombra projetada. Uma por tela ou por bloco |
| O usuário manipula | Relevo discreto com espessura sólida e fio de contorno, que afunda ao pressionar |
| O usuário só lê | Flat |
| Área que recebe conteúdo | Poço |

- **A tecla 3D anda sozinha.** Ao lado dela, a ação secundária é um link de
  texto, nunca outra caixa.
- **Hover não mente.** Só o que é clicável reage com elevação ou contorno.
- O dourado é acento pontual, um por tela.

## Movimento

- Seções entram uma vez, inteiras, e depois ficam paradas. Nada decorativo em
  laço.
- Com movimento reduzido, troca-se o canal do feedback, nunca se remove o
  feedback.
- Todo efeito para fora da tela e com a aba em segundo plano.

## Páginas públicas

`[D:F9]` Privacidade, Termos e a página de rota não encontrada usam o mesmo
cabeçalho e o mesmo rodapé da landing. As telas logadas usam o cabeçalho do app.

## Tema escuro

Desligado por ora (decisão de 17/10/2026, `docs/claude/tema-escuro.md`). Os
tokens continuam com a camada semântica que o permite voltar sem tocar em
componente.
