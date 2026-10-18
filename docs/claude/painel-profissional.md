# Painel do profissional

Parte do `CLAUDE.md` da raiz. A spec é `spec/frontend/painel-profissional.md`
(decisão F12, 18/10/2026).

### A casca

`features/clinicas/layouts/PainelProfissional` é a rota `/clinicas/:clinicaId`
com filhos. Ela carrega UMA vez a lista de clínicas, o painel da clínica e o trilho
ao vivo, e entrega tudo por contexto (`features/clinicas/contexto.ts`,
`useClinicaAberta`). Toda ação chama `recarregar` e a tela inteira se atualiza da
mesma leitura: a linha, o número do menu e o seletor nunca discordam.

- **Grade:** `menu | conteúdo | trilho` sob o cabeçalho. Menu e trilho grudam e
  rolam por dentro; o conteúdo rola com a página. Abaixo de 60rem, menu e trilho
  somem e entram as abas (`AbasDoCelular`).
- **O menu responde à própria largura**, por container query (`menu-da-clinica`),
  e não à tela: ele estreita pela escolha da pessoa e pela faixa de 60 a 75rem, e
  a regra de "só ícones" é uma só. O `AlternarModoSeguro` também lê esse contêiner.
- **A linha do paciente responde à largura da lista** (contêiner `pacientes`): o
  meio muda de largura com o menu recolhido e com o trilho.
- **O marco `<main>` é da casca**, nas duas cascas (`AppLayout` e o painel): o
  acompanhamento é a mesma tela nos dois lados, e com `<main>` próprio ele ficaria
  aninhado dentro do painel.

### O que não pode quebrar

- **Item de menu que o cargo não libera some**, não fica cinza. Quem decide é o
  servidor: o menu sai de `itensDoMenu(painel)`, que olha as seções que vieram.
  Rota de seção não liberada redireciona para Pacientes.
- **A ação do momento abre dentro da linha.** Nada de modal nem de tela nova para
  ler feedback ou marcar consulta. Resolvida, a lista troca por View Transition
  (`useListaComTransicao`), e a linha desliza para o bloco certo.
- **A prioridade de atenção é uma função pura** (`atencao.ts`, com teste):
  feedback não lido, consulta por marcar, atrás do previsto. "Quase em dia" não
  pede atenção; a barra já diz.
- **O trilho relê sozinho** (`useAoVivo`, a cada 6 s, só com a aba à vista). Com o
  backend, o tempo real do plano 01 troca o relógio por aviso; a tela não muda.
  O que chega novo acende por um instante e é anunciado numa região `aria-live`.
- **Números em selo usam `--cp-primary-deep`** com texto branco (5:1). O verde da
  marca com branco não passa em contraste em texto pequeno.
- **O cargo não leva dourado.** A coroa do responsável usa o verde dos outros
  cargos; a forma do ícone já os distingue. O dourado da tela fica com o que pede
  ação (as etiquetas de aviso), e um selo de identidade não é recompensa.
- **A linha não repete.** Com ação ("Ver 4 feedbacks", "Marcar consulta"), o
  botão diz o motivo e a etiqueta some; a etiqueta fica só para quem não tem ação
  ("Atrás do previsto", "Aguardando aceite").
- **No celular, o seletor mostra só o nome da clínica**, que é o que diz onde a
  pessoa está; o ícone e o cargo ficam na lista aberta.
- **A ação que fecha o painel da linha é a tecla 3D** pequena ("Marcar", "Marcar
  como visto"): só um painel abre por vez, então há no máximo uma tecla na tela.

### Rotas

`/dashboard` do profissional é uma porta (`InicioProfissionalPage`): vai à última
clínica aberta (`clinicaAtiva.ts`, `localStorage`) ou à primeira; sem clínica,
mostra criar ou entrar. `/clinicas/nova` e `/clinicas/procurar` vivem no
`AppLayout`, fora do painel: são tarefas de uma tela só.
