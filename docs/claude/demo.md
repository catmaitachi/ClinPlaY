# Demonstração, API de demonstração e perfis de teste

Parte do `CLAUDE.md` da raiz, separada para não ser carregada em toda sessão. A
spec é `spec/frontend/demo.md` (decisões F10 e F11).

### A demo não tem tela própria (18/10/2026)

O que o visitante vê pela landing ("Ver demonstração", no hero) são as telas do
sistema. Só a fonte dos dados muda: com um perfil de demo ativo, `lib/api`
responde pela **API de demonstração** (`lib/demo/`), que roda no navegador e
segue os endpoints dos planos de módulo. Quando o backend de um módulo existir,
as telas não mudam.

**Regra que não se quebra:** tela nova de módulo lê dados só por `lib/api`, com os
caminhos e formatos dos planos. Nada de `if (demo)` em componente. Se a tela
precisa de um dado que a API de demonstração não tem, o dado entra no
`lib/demo/servidor.ts` e no contrato (`features/<modulo>/types.ts`), e o plano do
módulo registra o endpoint.

### Como entrar

- `/demo` escolhe entre paciente e profissional. Por baixo, é `?demo=paciente` ou
  `?demo=profissional` em qualquer URL; `?demo=sair` volta ao normal. A escolha
  fica no `sessionStorage` da aba (`lib/demo/sessao.ts`).
- Só no `vite dev`: `?demo=admin`, `?demo=em-analise` e `?demo=desabilitada`, os
  perfis de estado da conta, para ver essas telas sem pedir login a ninguém
  (era o `?mock=`, que virou este mecanismo).
- **O `?demo=admin` tem dados** desde 21/10/2026 (`lib/demo/admin.ts`, plugado no
  servidor como a folha): todo `/api/admin/**` responde. As contas saem das pessoas do
  mundo (quem tem vínculo de profissional é fisioterapeuta; o resto, paciente) mais as
  duas contas de teste de administrador, com uma inativa e uma bloqueada para os filtros;
  conselhos e cupons são de exemplo, e as estatísticas são contadas dessas contas. As
  escritas valem até recarregar. Outro perfil que chame essas rotas recebe 403.
- O selo da demo é uma pílula navy curta ao lado da marca, no cabeçalho
  ("Demo" com o play da marca; "Teste" nos perfis de teste), desde 19/10/2026:
  antes era uma faixa fixa no canto de baixo, que cobria o fim das telas e
  disputava com as abas do celular. Tocado, abre um painel com "Demonstração com
  dados fictícios" e as ações de trocar de perfil, criar conta e sair. Trocar e
  sair recarregam a página: o cliente do Supabase decide na carga se lê a
  sessão real. A `SessaoDeDemonstracao` entrega o `DemoContexto` (arquivo
  próprio, `contexto.ts`, para o cabeçalho não carregar a sessão) e o
  `SeloDaDemo` lê dele; fora da demo, não aparece. Está no `AppLayout`, na
  `CabecaDoPainel`, no `AdminLayout` (num `.inicio` com `position: relative`,
  onde o painel se ancora, alinhado à marca) e nas telas de conta em análise e
  desabilitada (`ancora="selo"`, centrado na pílula).

### O que mora onde

| Peça | Onde |
|---|---|
| Quem está na demo | `lib/demo/sessao.ts` (`perfilDaDemo`, `entradaDaDemo`) |
| O "banco" fictício | `lib/demo/mundo.ts` (`criarMundo(hoje)`): pessoas, clínicas, cargos, acompanhamentos, prescrições, execuções |
| As regras | `lib/demo/regras/`: linha do tempo da prescrição, barra, streak, dias |
| Os endpoints | `lib/demo/servidor.ts` (`criarServidor(mundo, pessoaId)`) |
| A ponte com o navegador | `lib/demo/cliente.ts`, carregado por `import()` dentro do `lib/api` |
| A sessão sem Supabase | `features/auth/components/SessaoDeDemonstracao` (perfis em `perfis.ts`) |
| O selo ao lado da marca | `SessaoDeDemonstracao/SeloDaDemo.tsx`, lendo o `DemoContexto` de `contexto.ts` |
| A porta | `features/demo/pages/EscolhaDaDemoPage` (rota `/demo`) |

- **As datas são relativas a hoje.** O mundo nasce com `hoje + deslocamento`, então
  a demo nunca envelhece: a Marina sempre tem a consulta do joelho daqui a 3 dias.
- **O mundo vive na memória da aba.** Uma execução feita na demo é registrada e
  tudo reage (o exercício bloqueia, a barra anda, a streak sobe); recarregar
  recomeça do zero.
- **Os números são calculados, não escritos.** Barra, streak, liberação, prazo e
  adesão saem das regras sobre o histórico de execuções, como o servidor fará. O
  teste `servidor.test.ts` confere os números que a spec da demo promete
  (semana com perdeu, fez e folga, streak 4, barras 86/86, 23/45 e 21/21) e que nenhuma execução escrita cai num
  dia bloqueado. Mexeu no mundo, rode `npm test`.
- **Nada da demo grava na conta real.** Na demo, `lib/supabase.ts` cria o cliente
  com `persistSession: false`: ele não lê a sessão guardada, e qualquer chamada
  que escapasse sairia sem token.
- **Nada da demo pesa em quem não a abre.** O mundo e o servidor ficam no pedaço
  `cliente` (7,4 kB gzip), carregado só com um perfil ativo; a porta `/demo` é
  `lazy`. Medido em 18/10/2026: nenhum texto do mundo no pacote de entrada.

### As telas fora da demo: `lib/modulos.ts`

As telas de paciente e profissional existem desde a demo, mas o backend desses
módulos ainda não. Fora da demo, quem está logado de verdade continua vendo o
painel provisório, porque `moduloDisponivel('acompanhamentos')` e
`moduloDisponivel('clinicas')` são falsos até o servidor servir os endpoints.
**Quem fecha o backend de um módulo liga a chave dele em `lib/modulos.ts`, no
mesmo commit.**

### Duas implementações das mesmas regras

A regra de liberação, barra e streak existe em TypeScript (aqui) e vai existir em
Java (planos 08 e 09). Para não divergirem, os testes dos dois lados citam os
mesmos critérios de aceite (`ACO-A03` a `ACO-A05`, `ENG-A01` a `ENG-A06`). Quando o
backend de um módulo chegar, a API de demonstração daquele módulo continua
existindo para a demo, e uma divergência entre os dois é defeito de um deles.

### Contrato que a demo acrescentou aos planos

Endpoints que as telas usam e que os planos não listavam, já registrados neles:

- `GET /api/me/clinicas` e `GET /api/clinicas/{id}/painel` (plano 03): o painel
  junta numa resposta o que o cargo libera; seção que o cargo não libera não vem.
- `GET /api/me/streak` devolve também os últimos 7 dias, com o estado de cada um
  (plano 09, tarefa 4).
- `PUT /api/me/modo-seguro` (plano 02, tarefa 6), e `modoSeguro` no perfil.
- `GET /api/me/dispositivos`, `DELETE /api/me/dispositivos/{id}` e
  `POST /api/me/dispositivos/encerrar-outros` (plano 02, tarefa 7; no servidor real desde
  19/10/2026). Três aparelhos fictícios, recriados a cada carga.
- A folha de pagamento inteira (contratos, folhas, contracheques, lançamentos e
  rescisões, em `lib/demo/folha.ts`), na Clínica Movimento. A conta é
  `lib/demo/regras/folha.ts`, testada contra os valores do servidor.
- Do painel do profissional (F12), registrados nos planos 03, 06 e 07:
  `GET /api/clinicas/{id}/ao-vivo`, aprovar e recusar pedido, marcar consulta,
  criar clínica, buscar clínica e pedir vínculo; detalhe de paciente, de
  profissional e de exercício, permissões, desativar e reativar vínculo, editar
  exercício e editar clínica. Ver `docs/claude/painel-profissional.md`.
- No mundo, vínculos de paciente e de profissional têm id, estado e data; aprovar
  um pedido cria a pessoa e o vínculo; o histórico é tipado (`tipo`, `autorId`,
  `acao`, `alvo`). Nenhum exercício tem vídeo: um link inventado mostraria o vídeo
  de verdade de outra pessoa.

### O paciente fictício do trilho ao vivo

Na sessão de profissional, a API de demonstração faz um paciente agir sozinho: 12
segundos depois de abrir e a cada 35 segundos, até oito vezes, um paciente do
profissional (nunca a Marina) faz um exercício LIBERADO e responde o feedback, de
preferência na clínica aberta. Ele respeita as regras de liberação, e o teste
confere isso como confere o resto do mundo. O relógio é injetável
(`criarServidor(mundo, pessoa, { agora, simulacao })`): os testes avançam o tempo
em vez de esperar.

### Decisões de tela que valem fora da demo

- **"Último dia" só para prazo de vários dias**, e neutro (relógio, sem dourado):
  com intervalo de 1 dia o prazo é sempre o próprio dia, e marcar todo exercício
  diário como último dia seria ruído. O dourado da tela da paciente fica na semana.
- **O feito do dia fica na lista**, no fim, com a marca de feito. Na volta da
  execução ele aparece onde estava e desce (View Transitions; instantâneo com menos
  movimento), marcado "Feito agora" até a próxima visita. A lembrança vive no
  `sessionStorage` (`features/acompanhamentos/feitoRecente.ts`), lida uma vez.
- **A barra até a consulta saiu em 21/10/2026** (ENG-L1); no mesmo dia voltou uma barra, a dos últimos 7 dias (`BarraDaSemana`), sem marca de esperado, só nas telas do paciente.
- **A situação do cartão tem três níveis**, lidos da adesão dos últimos 7 dias:
  "Em dia" com 80% ou mais, "Quase em dia" (neutro) de 60% a 79%, "Atrás do
  previsto" (aviso; "Atrasado" no painel do profissional) abaixo disso. A regra é
  `situacaoDaAdesao`, em `features/acompanhamentos/formato.ts`.
- **A agenda da demo** (21/10/2026, `docs/claude/agenda.md`): o mundo tem
  `consultas` e `horarios`. As consultas nascem das sementes de cada
  acompanhamento (a última, que passou, e a próxima; só a de um ATIVO aponta para
  ele), mais três de pacientes sem conta (Paula hoje, Caio e uma cancelada da
  Renata), que desde 22/10/2026 são pacientes da clínica (`Pessoa.semConta`, com
  vínculo). A Paula tem o acompanhamento "Dor no ombro direito" esperando e o convite
  `paula-demo`: `/convite/paula-demo?demo=paciente` aceita como a Marina, que já é da
  Movimento, e as fichas se fundem. O "Fortalecimento do quadril" da Marina espera o
  pagamento. Ver `docs/claude/convites.md`. O Rafael atende na Movimento de segunda a sexta, 8h às 12h e 14h às
  18h, consultas de 50 minutos. A consulta da Marina no Respira é amanhã às 10h, para
  o "Confirmar presença" aparecer quando a demo abre de dia. A agenda compara com
  `instanteAgora()`: o `hoje` da demo com a hora do relógio.
- **Feedback pendente não se anuncia duas vezes.** No destaque, a tecla diz
  "Contar como foi" (com o ícone de conversa, não o triângulo, que é começar
  exercício) e a etiqueta some; na linha, que não tem tecla, a etiqueta fica. Quem
  volta pelo "Agora não" lê "A clínica já recebeu. Falta contar como foi."
- **O início da paciente é a "Cartela de carimbos"** (22/10/2026, escolhida pelo
  Lucas entre três estruturas; antes era a "Semana viva"). Contrato em
  `.impeccable/surfaces/`, decisões em `docs/claude/paciente.md`. Para ver o carimbo
  cair, faça um exercício da Marina até o fim e envie o feedback (ou "Agora não").
- **Cargo legível:** "Responsável" (dourado), "Profissional" (sem permissão) ou as
  permissões em lista natural ("Pacientes e agenda"), em `features/clinicas/cargo.ts`.
