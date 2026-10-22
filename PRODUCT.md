# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Profissional de fisioterapia**, muitas vezes responsável por uma clínica e vinculado a mais de uma. Monta a equipe, aprova pacientes, prescreve exercícios com intervalo e acompanha execução e feedback entre uma consulta e outra. É quem decide adotar o produto: 40 anos ou mais.
- **Paciente**, vinculado a uma ou mais clínicas. Faz o exercício em casa, no intervalo que o profissional propôs, guiado por um minijogo, e diz como foi.
- **Administrador do sistema**, que gere contas, conselhos e cupons e nunca vê dado de saúde.

## Product Purpose

O CRM da clínica de fisioterapia: agenda, pacientes, equipe e tratamentos num lugar só, levando o tratamento para dentro de casa sem perder o acompanhamento. A clínica sabe, a cada execução e sem esperar a próxima consulta, se o paciente fez o exercício e como se sentiu; o paciente tem um motivo para fazer todo dia. Sucesso é adesão real ao tratamento, visível para os dois lados.

## Positioning

CRM para clínicas de fisioterapia (decisão do Lucas, 21/10/2026). O diferencial dentro do CRM: O exercício prescrito vira um minijogo que conduz o ritmo (ida, volta, séries e descanso) nos tempos que o profissional definiu, e cada execução volta para a clínica com dificuldade e observação. O ritmo do jogo é a própria prescrição; não é gamificação colada por cima.

## Operating Context

- Multiclínica dos dois lados: um profissional atua em várias clínicas com permissões diferentes em cada uma, e um paciente pode ter acompanhamentos ativos em várias clínicas ao mesmo tempo.
- Dentro da clínica, o cargo é um conjunto de permissões (dono, exercícios, pacientes, profissionais, clínica, acompanhamentos, agenda).
- O acompanhamento não tem data de fim; o "em dia" é a adesão dos últimos 7 dias. A consulta mora na agenda e aponta, se quiser, para um acompanhamento; a streak é uma só por paciente, para todas as clínicas.
- Modo seguro do profissional, para quando outra pessoa pode ver a tela.

## Capabilities and Constraints

- A spec do sistema é a fonte de verdade: `spec/README.md`, `spec/00-sistema.md`, `spec/decisoes.md` e um arquivo por módulo em `spec/modulos/`. Este arquivo não repete regra de negócio.
- Só Brasil e só português.
- Web primeiro (React 19, TypeScript, Vite, CSS Modules); um app Flutter usará a mesma API depois.
- Nenhuma biblioteca de animação, 3D ou gráfico no frontend.
- Regra de negócio e limite de plano ficam no servidor; o cliente só exibe o que o servidor decidiu.

## Brand Commitments

- Nome ClinPlaY, com o "Y" final como play. A logo e a paleta (esmeralda, navy, dourado) são fixas: `spec/marca/README.md`. Os arquivos de `spec/marca/` não podem ser alterados.
- Copy sem travessão e frases curtas.
- Direção visual decidida pelo dono em 17/10/2026: profissional com gamificação nos detalhes, minimalista, pouco texto, ícones para indicar, muito respiro. Ver `spec/frontend/identidade-visual.md`.

## Evidence on Hand

- Não há cliente, depoimento, preço público nem métrica de resultado. Nada disso pode ser inventado (regra R12 da spec): demonstrações usam dados de exemplo, identificados como fictícios, e nunca números agregados que pareçam resultado do produto.

## Product Principles

1. O que acontece em casa chega na clínica na hora: toda tela do profissional responde "o paciente fez e como foi".
2. O jogo serve ao tratamento: tempos, intervalo e descanso vêm da prescrição e nunca são acelerados ou pulados.
3. Cada clínica vê só o que é dela, e cada pessoa só o que o cargo permite.
4. Nenhum número inventado: sem dado, a tela diz que não há dado.

## Accessibility & Inclusion

- WCAG AA como piso: contraste 4.5:1, foco visível, alvo de toque de 44px, movimento reduzido respeitado inclusive no minijogo (que troca a animação por texto e contagem).
- Público decisor de 40 anos ou mais; a conta tem preferências de tamanho de fonte, alto contraste, reduzir movimento e reduzir transparência.
