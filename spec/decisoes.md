# Registro de decisões

Cada linha é uma decisão que já existia no repositório (código, `CLAUDE.md`,
`docs/claude/`, Documento de Visão, diagrama de classes) ou uma divergência
entre esses documentos e o texto do Lucas de 10/10/2026. A coluna "Resultado" é o
que vale daqui em diante. Onde o código atual diverge do resultado, o plano
mestre lista a divergência e a tarefa que a resolve.

Todas as linhas abaixo foram decididas em **10/10/2026**, salvo as que trazem
uma data própria. Decisão nova entra no fim da tabela correspondente, com a data.

## Arquitetura

| Id | Decisão no código ou nos documentos | Resultado |
|---|---|---|
| A1 | Supabase Auth é o único provedor de login; o frontend fala direto com ele e o Spring só valida o JWT | Mantida |
| A2 | Perfil criado por endpoint, sem trigger nem hook nosso dentro do schema `auth` | Mantida |
| A3 | Papel e status lidos do banco a cada request, nunca do token | Mantida |
| A4 | Hibernate cria o schema (`ddl-auto=update`); FKs para `auth.users` e RLS aplicadas à mão | **Mudada:** Flyway; a V1 reproduz o schema existente e, dali em diante, tabelas, FKs e RLS viram migration (ver A11) |
| A5 | Monólito modular em Spring Boot 4.1 e Java 21 | Mantida; notificações nasce como módulo, não como serviço separado |
| A6 | Postgres do Supabase, schema `clinplay` | Mantida |
| A7 | API stateless com Bearer, UUID, ISO-8601, enum como string, erro `{codigo, mensagem, campos}`, identidade sempre do `sub`, `/api/admin/**` protegido por prefixo, nenhuma regra de negócio no cliente | Mantida |
| A8 | Cache só no cliente; cache no servidor recusado | **Mudada:** cache no servidor em Redis, que também distribui os eventos do WebSocket entre instâncias |
| A9 | Dispositivos lidos de `auth.sessions`, sem tabela própria; token de sessão encerrada é recusado | Mantida; desabilitar a conta passa a encerrar as outras sessões |
| A10 | Arquivos no Supabase Storage | Mantida |
| A11 | Em 10/10/2026 a spec previa refazer o sistema do zero (abandonado em 17/10/2026) | **Abandonada.** O código existente é a base e a spec é o alvo. O plano em `docs/superpowers/plans/` leva do código à spec. A A4 muda de "desde o primeiro commit" para "desde a V1 baseline" |
| A12 | O código usa "Fisioterapeuta" (`Role.FISIOTERAPEUTA`, tabela `fisioterapeutas`, pacote `profiles`) enquanto o glossário diz "Profissional" (17/10/2026) | O glossário vale também para o código (V12 e regra de nomes da seção 9 do sistema). A renomeação é feita por migration, em tarefa própria da fase 0, e não por busca e troca solta |
| A13 | A spec pedia duas coisas que se contradizem (17/10/2026): a FK da conta para `auth.users` com exclusão em cascata (PLA-03) e, ao excluir a conta, apagar a credencial mantendo o que a pessoa fez nas clínicas como "conta removida" (IDE-12). Apagada a credencial, a cascata leva a linha da conta | `[R:A13]` **Decisão por delegação:** a exclusão definitiva apaga a credencial no Supabase Auth, e a cascata apaga a linha da conta e com ela os dados pessoais. Toda FK dos outros módulos para a conta é anulável e `on delete set null`, e as telas mostram "Conta removida" quando ela é nula. Só preferências, inscrições de push e aceites acompanham a conta (`on delete cascade`). A cascata de PLA-03 fica como está, e vale também para quem apaga a credencial pelo painel do Supabase |
| A14 | Em 17/10/2026 existe, fora da `main`, a branch `feat/clinica-exercicios-tratamentos` com clínica, exercícios e tratamentos no modelo do diagrama de classes do grupo ("o diagrama manda", decisão do grupo de 12/10/2026), que diverge desta spec em pontos listados no plano mestre | A branch é a base dos módulos `clinicas`, `exercicios` e `acompanhamentos`: integra-se e alinha-se à spec, sem reescrever. Onde o texto do Lucas e o acordo do grupo conflitam, vale o texto do Lucas, e cada caso espera o "sim" dele (decisões 6 a 10 do plano mestre) |

## Conta e administração

| Id | Decisão no código ou nos documentos | Resultado |
|---|---|---|
| P1 | Três papéis (paciente, fisioterapeuta, administrador); uma conta tem um papel só | Mantida |
| P2 | Status `INATIVO` com dois significados, separados por um campo | **Mudada:** estados explícitos (pendente, ativa, bloqueada, desabilitada) |
| P3 | Desabilitar em duas etapas: o dono desabilita e pode reativar; exclusão 2 anos depois | Mecanismo mantido; **prazo a rever** (ver pergunta em aberto em `00-sistema.md`) |
| P4 | Admin se cadastra por caminho escondido (Konami Code), nasce sem acesso, liberação manual no banco | Mantida, com a liberação feita pelo painel |
| P5 | Fisioterapeuta "não verificado" até ter CPF validado por gov.br | **Removida:** a autenticação com gov.br sai |
| P6 | E-mail confirmado por código de 6 dígitos; login social só Google | Mantida; Facebook fica fora |
| P7 | Cinco preferências de apresentação guardadas no servidor | Mantida |
| P8 | Conselhos mantidos pelo admin; profissional tem registro, conselho e especialidade | Mantida |
| P9 | Cupom percentual ou fixo, com vigência, limites e restrição a planos por nome | Mantida; planos viram catálogo e o cupom passa a ser aplicado e contado |
| P10 | Admin convida, edita, troca papel, bloqueia e exclui usuários; outro admin é só leitura | Mantida |
| P11 | Busca e paginação andam juntas, no servidor quando a lista pode passar de centenas | Mantida |

## Frontend

| Id | Decisão no código ou nos documentos | Resultado |
|---|---|---|
| F1 | React 19, TypeScript, Vite, CSS Modules, React Compiler; sem biblioteca de animação, 3D ou gráfico | Mantida |
| F2 | Cinco critérios: mobile primeiro, contraste AA, orçamento de pacote, pasta por feature, escalabilidade | Mantida como requisito não funcional |
| F3 | Paleta esmeralda, navy e dourado, e a logo | Mantida e fixa (ver `marca/`); neumorfismo, tecla 3D e tipografia se decidem na spec de frontend |
| F4 | Regras finas de UI dos documentos antigos | Fora da spec do sistema; referência para a spec de frontend |
| F5 | Copy sem travessão e sem métrica inventada | Mantida |
| F6 | O código tem uma landing própria (`features/landing`, com LavaLamp e DotMesh; `docs/claude/landing.md`). Decisão de 10/10/2026, tomada sem considerá-la | A landing vive no frontend do produto e é carregada sob demanda. Animação, vidro e 3D são código próprio: um motor em TypeScript orquestra tudo o que se move, e referência externa é adaptada, não instalada. A F1 continua valendo como está |
| F7 | (17/10/2026) A landing refeita no produto (`features/landing`, `docs/claude/landing.md`), focada na clínica e minimalista | Aprovada pelo Lucas no lugar de "A contagem" (LAN-Q5). Da F6 continuam a carga sob demanda e a regra de adaptar referência; o motor em TypeScript era o mecanismo de "A contagem" e não se aplica à landing atual, que anima com CSS e um observador só. Ver [frontend/landing.md](frontend/landing.md) |
| F8 | (17/10/2026) Direção visual: profissional com gamificação nos detalhes; minimalista, pouco texto, ícones, respiro; material por função; a tecla 3D anda sozinha | Vale para o produto inteiro. Ver [frontend/identidade-visual.md](frontend/identidade-visual.md) |
| F9 | (17/10/2026) Tipografia e chrome público da landing para o site inteiro | Inter no texto, Nunito nos títulos e na marca, e a escala da landing em todas as telas (o piso de 18px do corpo, da LAN-P2, deixa de valer). Privacidade, Termos e a rota não encontrada usam o cabeçalho e o rodapé da landing |
| F10 | (18/10/2026) Demonstração acessível pela landing | O hero ganha a tecla 3D "Ver demonstração"; a demo mostra uma paciente com acompanhamentos ativos em três clínicas, com andamentos diferentes, e um profissional em três clínicas com cargos e pacientes diferentes; o paciente joga a Bolha. Ver [frontend/demo.md](frontend/demo.md) |
| F11 | (18/10/2026) A demo são as telas reais com dados fictícios | Nenhuma tela só da demo: no modo demo, uma API de demonstração no navegador responde no lugar do backend, seguindo os endpoints dos planos. O código é o do produto e serve desde já para ver e melhorar o desenho das telas |
| F12 | (18/10/2026) O painel do profissional é por clínica, com menu lateral e trilho ao vivo | Desktop primeiro: menu lateral recolhível com o que o cargo libera, conteúdo no meio e, à direita, um trilho discreto com pedidos de vínculo, consultas de hoje e o que os pacientes acabaram de fazer. O seletor de clínica fica ao lado do retrato, com "Criar uma clínica" e "Entrar em uma clínica". A clínica abre em Pacientes, com quem pede atenção no topo e a ação na própria linha. No celular, abas embaixo e o trilho vira a aba "Ao vivo". Na demo, as ações funcionam na memória da aba. Ver [frontend/painel-profissional.md](frontend/painel-profissional.md) |

## Divergências entre o texto novo e os documentos antigos

| Id | Documentos antigos | Texto de 10/10/2026 | Resultado |
|---|---|---|---|
| V1 | Folha de pagamento, contracheque, contrato de trabalho, rescisão | Não cita | ~~Fora~~ **Revista em 19/10/2026: dentro, isolada** atrás da permissão Folha, fora do núcleo do produto. Ver [modulos/folha.md](modulos/folha.md) |
| V2 | Agenda com horários, consultas remarcáveis e Google Calendar | Só "data da próxima consulta" | **Dentro**, para o profissional usar e consultar |
| V3 | Vínculo por solicitação que a clínica aprova | Convite da clínica e busca de clínica pública | **Todo vínculo exige uma aprovação** |
| V4 | Profissional sem permissão solicita criação ou edição de exercício | Não cita | **Dentro** |
| V5 | Modo seguro do profissional | Não cita | **Dentro** |
| V6 | Histórico de eventos da clínica | Não cita | Dentro |
| V7 | Admin mantém planos e gerencia clínicas | Não está na lista do admin | Dentro |
| V8 | Termos e política versionados, com registro de aceite | Não cita | Dentro |
| V9 | Feedback com nota de 0 a 5 | Nível de dificuldade e observação | **Dentro** (ver leitura abaixo) |
| V10 | Sequência em dias corridos por clínica, com calendário | Streak dinâmica pelos intervalos prescritos | Vale o texto novo |
| V11 | Sem equivalente | Preço "cobrado do profissional" | Lido como cobrado do **paciente**, com repasse à clínica |
| V12 | "Fisioterapeuta" e "Tratamento" | "Profissional" e "Acompanhamento" | Glossário único (ver leitura abaixo) |
| V13 | Preferência de notificação por clínica | Opt-in de push de lembrete | **Dentro, com opções gerais e específicas** |

"Por ora": os itens V2, V4, V5, V6, V7, V8, V9, V11, V12 e V13 ficam na spec por
enquanto e podem ser revistos.

## Leituras minhas

As respostas de 10/10/2026 foram curtas, e em quatro pontos eu escolhi uma
leitura. Com a delegação registrada mais abaixo, elas valem como estão escritas
na coluna "Como li", até o Lucas dizer o contrário.

| Id | Como li | Leitura alternativa |
|---|---|---|
| V3 | Convite (clínica chama a pessoa) precisa do aceite da pessoa; solicitação (pessoa pede entrada) precisa da aprovação da clínica. Nenhum vínculo nasce de um lado só. | O convite também passaria por uma segunda aprovação da clínica depois do aceite |
| V9 | O feedback é o nível de dificuldade numa escala de 0 a 5, mais uma observação. A nota antiga e o "nível de dificuldade" novo são o mesmo campo. | São dois campos: uma nota de 0 a 5 sobre a execução e, à parte, um nível de dificuldade |
| V12 | Vale o vocabulário do texto novo: "Profissional" e "Acompanhamento". "Fisioterapeuta" e "Tratamento" ficam registrados como sinônimos antigos. | Vale o vocabulário antigo: "Fisioterapeuta" e "Tratamento" |
| ACO-Q2 | O texto diz "intervalos obrigatórios" e "bloqueado quando em descanso". Com a resposta ACO-Q2, li dois bloqueios: entre uma execução e a próxima, o exercício fica bloqueado até o intervalo passar; dentro da execução, o minijogo não deixa pular o descanso entre as séries. | Só existe o bloqueio entre execuções, e o descanso entre séries pode ser pulado |

## Perguntas respondidas

O id é o da pergunta no arquivo onde ela estava. Cada resposta é citada na spec
como `[D:id]`.

| Id | Pergunta | Resposta | Data |
|---|---|---|---|
| S1 | Onde o paciente usa: PWA, web com app depois, ou app desde a primeira versão | Web na primeira versão, app depois | 10/10/2026 |
| ACO-Q1 | Como o profissional escreve o intervalo | O intervalo é o tempo até a próxima vez em que o exercício tem de ser feito. Exemplo: 1 dia | 10/10/2026 |
| ACO-Q2 | Intervalo e descanso são o mesmo valor? | Não. Descanso é o tempo entre séries, dentro de uma execução. Intervalo é o tempo entre uma execução e a próxima | 10/10/2026 |
| MIN-Q1 | Quais minijogos existem na primeira versão | Dois. Bolha: uma bolha expande e retrai. Dash: um ícone se movimenta da esquerda para a direita e vice-versa | 10/10/2026 |
| M1 | O MVP cobra dinheiro de verdade? | "Tudo real com mock de teste": assinatura e cobrança do paciente com repasse funcionam de ponta a ponta, sobre um gateway simulado | 10/10/2026 |
| M2 | O que entra no MVP? | Tudo da spec: os 12 módulos, só em ordem de construção | 10/10/2026 |
| LAN-Q1 | Quem a landing precisa convencer | Profissionais e clínicas, de 40 anos ou mais | 10/10/2026 |
| LAN-Q2 | O que o visitante faz ao fim da landing | Cria a conta. O botão não leva a nada por ora | 10/10/2026 |
| LAN-Q3 | Onde a landing vive, dado que a F1 proíbe biblioteca de animação e 3D | "essa regra pode mudar, a landing page vai viver junto com o projeto, animações devem ser orquestradas por um motor próprio em TS q cordenará o sistema a fim de ter otimização, toda referencia deve ser adaptada" | 10/10/2026 |
| LAN-Q4 | Que material real a landing pode mostrar | Nenhum: "deixe mocks com esboço do sistema e lembrete interno para trocar com o sistema pronto" | 10/10/2026 |
| LAN-Q5 | Qual a direção visual da landing | "A contagem": a primeira tela é o minijogo Bolha rodando no ritmo prescrito | 10/10/2026 |

Como li a LAN-Q3: a F1 não precisou mudar. Com motor próprio e referências
adaptadas, a landing não instala nenhuma biblioteca de animação, 3D ou gráfico.
A decisão está na linha F6, e o resto da landing em
[frontend/landing.md](frontend/landing.md).

Como li a M1: o fluxo inteiro existe e é testável (página de pagamento, aviso do
gateway, repasse, reembolso, renovação), mas nenhum dinheiro circula. O gateway
de verdade entra depois, trocando uma implementação, sem mudar as regras.

## Delegação de 10/10/2026

Nas palavras do Lucas: "para um mvp mais rápido, deixo para cada questão em
aberto vc responder o q for mais sensato, se eu n reclamar posteriormente é um
acerto. se tiver alguma pergunta muito estrutural pergunte agr".

O que foi feito com isso:

- As duas perguntas estruturais foram feitas na hora e são a M1 e a M2 acima.
- Todas as outras perguntas em aberto, e todas as propostas que ainda não
  tinham aprovação, foram decididas por mim. Cada uma está na seção "Decisões
  por delegação" do arquivo onde nasceu, com o id original (`XXX-Qn` para o que
  era pergunta, `XXX-Pn` para o que era proposta), e é citada na spec como
  `[R:id]`.
- São 96 perguntas e 43 propostas, em `00-sistema.md` e nos 12 módulos.
- Uma decisão por delegação muda como qualquer outra: o Lucas reclama, a linha
  é corrigida no módulo, e a correção ganha data aqui embaixo.

### As que mais merecem um segundo olhar

Não são dúvidas minhas: são as decisões em que uma opinião diferente da sua
mudaria mais coisa.

| Id | Decisão | Onde |
|---|---|---|
| ACO-Q12 | O intervalo é só em dias inteiros, de 1 a 30. Não existe "três vezes ao dia" no MVP | `modulos/acompanhamentos.md` |
| ACO-Q11 | O dia vira à meia-noite no fuso da clínica: quem executa às 23h tem o exercício liberado uma hora depois | `modulos/acompanhamentos.md` |
| ACO-Q3 | O paciente precisava aceitar o acompanhamento antes de ele começar (revogada em 22/10/2026 pela ACO-L1) | `modulos/acompanhamentos.md` |
| ENG-Q1 e ENG-Q2 | Uma streak por paciente: sobe em dia com execução, zera em qualquer prazo perdido, dia de folga é neutro | `modulos/engajamento.md` |
| MIN-Q2 | O minijogo só conduz o ritmo; o paciente não toca na tela durante as repetições | `modulos/minijogos.md` |
| EXE-Q1 | Vídeo é link do YouTube ou do Vimeo, sem envio de arquivo | `modulos/exercicios.md` |
| AGE-Q1 | A data da próxima consulta vem da agenda; não há campo separado | `modulos/agenda.md` |
| ASS-Q4 | Clínica com assinatura vencida: a equipe só lê, o paciente continua executando | `modulos/clinicas.md` |
| NOT-Q2 | No máximo um lembrete push por dia, no horário que o paciente escolher | `modulos/notificacoes.md` |
| S3 | Conta desabilitada é excluída depois de 6 meses (eram 2 anos) | `modulos/identidade.md` |
| IDE-Q1 | Ninguém confere o registro do profissional no MVP | `modulos/identidade.md` |
| S4 | A premissa sobre dado de saúde precisa de um advogado antes de dados reais | `00-sistema.md` |

## Correções depois da delegação

Nenhuma até agora.

## Mudanças de rumo depois da delegação

| Data | Mudança | Efeito |
|---|---|---|
| 22/10/2026 | O Lucas decidiu que o paciente cadastrado só com nome e contato fica na clínica, como paciente sem conta (CLI-L1); que o convite é um link enviado pelo sistema, montado sobre um serviço genérico de mensagens com e-mail (Resend) e WhatsApp (Meta Cloud API), aceito numa página própria, para paciente e para profissional; que notificação só vai para contato confirmado, com o convite como exceção, e o telefone se confirma por código pelo WhatsApp no perfil (NOT-L1); e que o paciente não aprova mais o acompanhamento: o profissional cria com os exercícios, vale na hora para quem tem conta e espera o convite para quem não tem, e com preço fica travado até o pagamento, com a cobrança nascendo no "Pagar" (ACO-L1) | R4 e SIS-A03 revistas em `00-sistema.md`; `modulos/clinicas.md` (CLI-18, CLI-Q4 revista, CLI-A16 a A19), `modulos/acompanhamentos.md` (ACO-18, ACO-Q3 revogada, ACO-P3 revista, ACO-A01 reescrito, ACO-A16 a A18), `modulos/pagamentos.md` (PAG-Q9 revista, PAG-A11), `modulos/agenda.md` (AGE-L1 revista), `modulos/notificacoes.md` (NOT-06, NOT-07, NOT-Q5 revista, NOT-A10 a A13) |
| 22/10/2026 | O Lucas pediu que o gráfico de adesão por semana não caia por um exercício que ainda nem liberou: a vez devida passou a ser a feita ou o prazo perdido, e o que não liberou ou está no prazo não conta (ENG-P1 revista); a ficha da semana troca o "x de y" pelo balão do último feedback, e a célula de próxima consulta ganha a faixa do mês, o horário de início e fim e a confirmação do paciente | `modulos/engajamento.md` (ENG-P1, ENG-A10, ENG-A11); o contrato ganha `ultimoFeedback.exercicio`, `ultimoFeedback.observacao`, `proximaConsultaDuracao` e `proximaConsultaConfirmada` |
| 21/10/2026 | O Lucas deixou a barra dos últimos 7 dias só para o paciente (na tela do acompanhamento e no cartão do início): o profissional lê o gráfico por semana e, nas listas, o número com a situação. E anotou, para depois, a barra pela semana do calendário como missão semanal (ENG-L2) | `modulos/engajamento.md` |
| 21/10/2026 | O Lucas pediu a barra de volta, medindo os últimos 7 dias (o mesmo número da adesão, sem marca de esperado), na tela do acompanhamento, no cartão do paciente e nas listas do painel; e a célula de próxima consulta do acompanhamento redesenhada, com um estado próprio para quando não há consulta | `modulos/engajamento.md` (ENG-L1 ganha a barra); nenhuma regra de cálculo mudou |
| 21/10/2026 | O Lucas decidiu que o ClinPlaY se apresenta como CRM para clínicas de fisioterapia (S-L1), com isso no título do hero; que a agenda vira um módulo à parte, em que a consulta existe por si, com paciente obrigatório (cadastrado ou só nome e telefone ou e-mail, guardados só na consulta) e acompanhamento opcional, o profissional escolhido por quem tem a permissão de agenda, faixas de atendimento, e o paciente vendo, cancelando e confirmando nas 24h antes (AGE-L1 a AGE-L6); e que o acompanhamento não tem fim e perde a barra de progresso, mantendo o gráfico, com o "em dia" passando a ser a adesão dos últimos 7 dias (ENG-L1) | `00-sistema.md` §1 e glossário; `modulos/agenda.md` reescrito; `modulos/engajamento.md` troca a barra pela adesão de 7 dias; `modulos/acompanhamentos.md` sem término; `frontend/landing.md`, `frontend/painel-profissional.md` e `frontend/demo.md` acompanham |
| 20/10/2026 | O Lucas decidiu trazer os pagamentos do Isaias e as estatísticas do Lucas Aguiar (repositório da disciplina): o gateway é o Mercado Pago real em sandbox, e não o simulado; a conta de recebimento é a conta do Mercado Pago da clínica conectada por OAuth, e não titular, documento e chave Pix; o tempo real dos pagamentos é uma releitura a cada 15 segundos até o STOMP da fundação. Antes, o backend passou a servir o contrato do painel e dos acompanhamentos (execução e feedback inclusos), para o pagamento nascer ligado ao servidor. O que o dono vê do dinheiro recebido fica num item próprio, Recebimentos; "Pagamentos" continua sendo a folha | `modulos/pagamentos.md` revisada (PAG-04, PAG-Q1, PAG-Q4, entidade Conta de recebimento, tempo real); D26 do plano mestre resolvida |
| 20/10/2026 | O Lucas decidiu trazer a `financeiroGerente` (Laura): o cálculo com os descontos legais (RF26), o fechamento do mês (RF28) e o contracheque em PDF (RF29) entram na folha, aproveitando a lógica dela e refazendo as telas no painel; o cálculo fica dentro do contracheque, sem página própria, e o PDF da demo é um arquivo de exemplo fixo | `modulos/folha.md` ganha FOL-06 a FOL-08 e os critérios FOL-A05 a FOL-A08; o atraso passa a contar minutos (FOL-A01 reescrito, mesmo valor) |
| 19/10/2026 | O Lucas decidiu trazer a `integra/geral` (Davi e Isaias) para o app: a folha de pagamento entra, isolada atrás de uma permissão própria (os RF24, RF25 e RF27 da lista da disciplina pedem), e o vocabulário e o banco da branch se alinham à spec já na integração (pacotes, "acompanhamento", Flyway) | V1 revista; `modulos/folha.md` criado; a permissão Folha volta à lista de `clinicas.md`; D11 e D21 do plano mestre resolvidas |
| 17/10/2026 | O Lucas desistiu de refazer o sistema do zero e pediu que a spec virasse um plano sobre o repositório ClinPlaY existente, com revisão de qualidade, integração, arquitetura e implementação minuciosa do que falta | A11 e A12; a spec ganha a seção "Situação no código" em cada módulo; o plano mestre lista as divergências. Nenhuma decisão funcional de 10/10/2026 mudou |
| 19/10/2026 | O aviso da demonstração deixa a faixa fixa no canto de baixo e vira um selo ao lado da marca, no cabeçalho, que abre as mesmas ações (trocar de perfil, criar conta, sair) | F10/F11 refinadas em `frontend/demo.md`; nenhuma regra de negócio mudou |
| 19/10/2026 | Os detalhes de paciente, profissional e clínica seguem a língua do quadro do acompanhamento: a cabeça de detalhe (a clínica deixa a barra da aba), um quadro de fio fino com o conteúdo e a ficha, títulos com ícone e uma palavra, listas e ficha em linhas com fio; as contagens da clínica viram linhas | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 19/10/2026 | A tela do exercício mostra, embaixo do vídeo, a dificuldade média por semana do exercício nas últimas 8 semanas, juntando todos os pacientes da clínica (só a média, sem quem); o detalhe do exercício ganha `dificuldadePorSemana`. Nas janelas de editar, ajustar e adicionar, o celular fica fora do painel, à direita, maior e no meio da altura do painel; as prévias (na tela do exercício e no acompanhamento) são só o celular, solto, com a cabeça numa pílula da largura dele, em cima | F12 refinada em `frontend/painel-profissional.md`; o detalhe do exercício ganha um campo de leitura, sem regra de negócio nova |
| 19/10/2026 | O exercício tem um molde só, no desenho de uma página de vídeo: o vídeo grande à esquerda com as instruções e os cuidados embaixo e, numa lateral à direita, o celular com o minijogo e os ajustes (os tempos). Na tela do exercício da biblioteca, o celular fica escondido e abre pela pílula "Prévia" (a janela se chama só "Prévia"), e as instruções e os cuidados vão para a lateral, antes dos ajustes. Vale nas janelas de Prévia e Ajustar do tratamento e nos formulários de exercício; o minijogo se escolhe numa lista, porque serão muitos | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | O exercício do acompanhamento repete o quadro da visão geral (o nome com Prévia e Ajustar, o gráfico e a tabela num quadro arredondado, com um fio no meio) e a tabela fica só com fios entre as linhas | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | Retorno da décima rodada: o exercício do acompanhamento vira tabela de linhas visíveis, com etiquetas e objetivo saindo da cabeça para a tabela e a legenda do gráfico; consultas de hoje descrevem o tratamento; mais espaço sob o título do "Feito em casa" | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | Décima rodada de retorno do Lucas: no exercício do acompanhamento, mais respiro, a dificuldade por semana à esquerda e a ficha (receita e em casa) à direita, as execuções embaixo de tudo; a consulta junto da barra até ela, com marcar ou trocar ali; "Feito em casa" e "Consultas de hoje" no ritmo de linha dos pedidos; filtro de pacientes com ou sem acompanhamento ativo; passada do impeccable no painel | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | O Lucas achou o acompanhamento e o "Feito em casa" densos demais: o trilho agrupa pelo dia e junta os eventos seguidos do mesmo acompanhamento numa linha (nome, vezes, nota em pontos); no acompanhamento, barra e adesão num quadro só, receita numa linha e sem a clínica repetida | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | Telas de detalhe padronizadas e redesenhadas, como o Lucas pediu na quinta rodada para depois: paciente, profissional, exercício e a aba Clínica num molde só (cabeça com pílulas, conteúdo à esquerda, ficha ou celular à direita), e desativar vínculo como pílula com janela de confirmação | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | Nona rodada de retorno do Lucas sobre o painel do profissional: respiro igual dos dois lados no menu; botão do trilho à esquerda do seletor de clínica; no exercício do acompanhamento, a receita e a dificuldade lado a lado, e o que o paciente vê (vídeo, instruções, cuidados e a prévia no celular) junto numa janela | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | Oitava rodada de retorno do Lucas sobre o painel do profissional: o trilho recolhe por um botão no cabeçalho; as laterais abrem e recolhem deslizando; os exercícios do acompanhamento num carrossel, com respiro e o vídeo de apoio; menos zoom na prévia do celular | F12 refinada em `frontend/painel-profissional.md`; o vídeo no detalhe é o do exercício, lido sempre dele (EXE-Q4); nenhuma regra de negócio mudou |
| 18/10/2026 | Sétima rodada de retorno do Lucas sobre o painel do profissional: nota em pontos no "Feito em casa", à direita, embaixo da hora; respiro à direita no menu; "Ver feedbacks" em colunas, alinhado ao nome, com o visto à direita da nota e "Marcar todos" como botão; criar e excluir exercício; exercício no mesmo molde de adicionar e ajustar (informação à esquerda, celular à direita); editar a clínica em janela, por botão; vídeo do exercício em destaque | F12 refinada em `frontend/painel-profissional.md`; criar e excluir exercício (EXE-03, excluir arquiva o já prescrito, EXE-Q3) e o vídeo dentro da tela (EXE-Q1) entram na demonstração, regras que a spec já tinha |
| 18/10/2026 | Sexta rodada de retorno do Lucas sobre o painel do profissional: barras de rolagem que não mexem no tamanho; quique nos interruptores; feedbacks alinhados à foto e "Marcar todos" embaixo; novo acompanhamento e convite em janelas; "Tratamentos" vira "Acompanhamentos"; campos sem o recuo de ícone; finalizar com tecla de perigo; ações dos popups à direita; "Ajustar" como botão; cartão do exercício enxuto; contagem do histórico ao lado do "Limpar filtros"; criar e entrar em clínica como janelas; foto do profissional à direita do nome; "esperado hoje" alinhado ao fim da barra | F12 refinada em `frontend/painel-profissional.md`; propor acompanhamento (ACO-Q3) e convidar (CLI-08) entram na demonstração, regras que a spec já tinha; o nome na tela volta a ser o da spec, acompanhamento |
| 18/10/2026 | Quinta rodada de retorno do Lucas sobre o painel do profissional: o nome da aba volta como primeira coisa do painel de controle, com as letras subindo; filtros em linha e "Limpar filtros" ao lado do botão; Tratamentos com filtro de engajamento, "Da equipe" com a foto de quem conduz e busca pelo profissional; feedbacks abrindo deslizando no molde das execuções; hover que desliza nas listas; letras subindo nos campos; respiro no histórico; execuções por exercício; trocar a consulta pelo tratamento; ações do tratamento em janelas que descem do topo; prévia num celular; nomes da ida e da volta | F12 refinada em `frontend/painel-profissional.md`; `modulos/minijogos.md` ganha os nomes da ida e da volta (pedido do Lucas); o contrato ganha `PUT /api/acompanhamentos/{id}/consulta`, `profissional` na linha, `acompanhamentosDaEquipe`, `tratamentos` no detalhe do profissional, `meu` e `acoes` |
| 18/10/2026 | Quarta rodada de retorno do Lucas sobre o painel do profissional: abas sem título, começando pelo painel de controle (busca, filtros recolhidos, ações); agenda só em calendário; respiro nas listas; execução nova simplificada; barra e adesão em coluna; exercício com tendência em etiqueta, gráfico da altura da ficha e prévia ao ajustar; foto do paciente fora no modo seguro; permissões com interruptor; entrada animada das abas; aba Clínica enxuta; criar e procurar clínica na casca do painel | F12 refinada em `frontend/painel-profissional.md`; o contrato ganha `avatar` do paciente, que o modo seguro anula (IDE-18, regra que já existia); permissão passa a valer no toque, sem "Salvar" |
| 18/10/2026 | Terceira rodada de retorno do Lucas sobre o painel do profissional: laterais sem caixa (só um fio), mais respiro no trilho, busca nas listas, filtros no histórico, listas na largura toda, seletores da agenda ao lado do Hoje, a marca levando ao início, e o tratamento detalhado, editável e com gráficos de linha | F12 refinada em `frontend/painel-profissional.md`; mudar o tratamento (ACO-13, ACO-14) entra na demonstração, sem regra de negócio nova; os painéis laterais da segunda rodada saem |
| 18/10/2026 | Segunda rodada de retorno do Lucas sobre o painel do profissional: trilho que recolhe, seletor enxuto, painéis laterais com fio, aba Pacientes (a de antes vira Tratamentos), páginas de detalhe com edição, agenda em calendário, histórico com ícones e links, clínica detalhada e editável | F12 refinada em `frontend/painel-profissional.md`; nenhuma regra de negócio mudou |
| 18/10/2026 | O Lucas achou o painel do profissional ruim de usar ("muitos cliques para fazer qualquer coisa") e pediu o desenho do notebook da landing: menu lateral, conteúdo, trilho ao vivo e troca de clínica no cabeçalho | F12; `frontend/painel-profissional.md` criado; a lista de clínicas e as abas dentro da clínica saem |
| 17/10/2026 | O Lucas aprovou a landing refeita no produto no lugar de "A contagem" e pediu que a linguagem dela fosse aplicada ao resto do site, junto ao plano | F7, F8 e F9; `frontend/landing.md` reescrito; `frontend/identidade-visual.md` criado; LAN-P1 a LAN-P9 e LAN-A01 a LAN-A05 deixam de valer |
