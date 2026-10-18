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
- **Menu e trilho são painéis**: fio `--cp-border-faint` em volta e fundo
  `--cp-painel-lateral` (um tom acima da base), com separadores entre as seções. A
  coluna só segura o painel, com respiro. Sutil de propósito: separa sem virar caixa.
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

- **O trilho recolhe por seção** (`clinplay:trilho-fechadas`, `localStorage`). O
  anúncio do que chegou fica FORA das seções, para valer mesmo com elas recolhidas.
- **Pedidos com botões só de ícone**, sempre com `aria-label` ("Aprovar Renata
  Costa") e `title`; o alvo de 44px vem de um `::after` que não engorda a linha.
- **A lista do seletor é enxuta**: ícone do cargo, nome, pendências ou a marca da
  aberta. O cargo por extenso fica no detalhe do profissional.

### Detalhes e edições

- **Lista leva ao detalhe; detalhe edita ali mesmo.** Pacientes, Profissionais e
  Exercícios seguem o mesmo molde (`pages/secoes.module.css` para as listas,
  `pages/detalhe.module.css` para os detalhes). Editar é um link "Editar" que troca
  a leitura pelo formulário na mesma página; a tecla 3D é o "Salvar".
- **Desativar pede confirmação e diz a consequência** (`GestaoDoVinculo`):
  tratamentos suspensos para paciente; tratamentos a repassar para profissional.
  Reativar é direto, porque devolve tudo.
- **Permissões** (`EditorDePermissoes`): a caixa trava o que a pessoa não pode
  mudar e diz por quê; o servidor confere de novo. Depois de salvar, a chave do
  componente muda e ele remonta a partir do que foi gravado.
- **Prévia do exercício** (`PreviaDoExercicio`): um poço com o resumo e "Ver
  prévia"; tocado, o mesmo `Jogador` do paciente roda ali dentro, sem registrar nada.
- **Criar e editar clínica usam o mesmo formulário** (`FormularioDaClinica`),
  genérico na resposta do envio. CNPJ é opcional (CLI-Q1).
- **Histórico tipado**: o ícone sai de `tipo`, e autor e alvo viram link só quando
  o cargo abre a tela de destino (pacientes, profissionais, exercícios); sem a
  permissão, ficam como texto, para não levar a um 403.
- **Agenda**: calendário do mês por padrão (`calendario.ts`, função pura testada;
  `CalendarioDoMes` é uma `<table>` com botões por dia, e por container query vira
  pontos no celular) ou lista por dia (`ListaDeConsultas`). A escolha fica em
  `clinplay:agenda-modo`. Consulta de outro profissional é só leitura.
- **"Tratamentos" é o nome na tela** para acompanhamento, inclusive a permissão
  `ACOMPANHAMENTOS`; a spec e o contrato continuam dizendo acompanhamento.

### Rotas

`/dashboard` do profissional é uma porta (`InicioProfissionalPage`): vai à última
clínica aberta (`clinicaAtiva.ts`, `localStorage`), em Tratamentos, ou à primeira;
sem clínica, mostra criar ou entrar. As seções: `tratamentos`, `agenda`,
`pacientes`, `profissionais`, `exercicios`, `historico`, `clinica`, `ao-vivo`, com
`/:id` nas quatro primeiras listas que têm detalhe. `/clinicas/nova` e `/clinicas/procurar` vivem no
`AppLayout`, fora do painel: são tarefas de uma tela só.
