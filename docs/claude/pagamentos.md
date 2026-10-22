# Pagamentos: a cobrança do acompanhamento pelo Mercado Pago

O paciente paga o acompanhamento que aceitou, e o dinheiro cai na conta do Mercado Pago da
clínica (`spec/modulos/pagamentos.md`). Feito pelo Isaias no repositório da disciplina
(commits `816ea16`, `b1061f8`, `a10962d` e `14dc58b`, 20/10/2026) e portado para cá no
mesmo dia (plano `~/.claude/plans/meu-colega-isaias-junto-frolicking-journal.md`, fatias
7 e 8). As regras e os testes são os dele; mudaram o vocabulário, as rotas, o histórico e
as telas.

| Onde | O quê |
|---|---|
| `services/backend/.../modules/pagamentos` | modelos, gateway, serviços, controllers (migration V8) |
| `services/backend/.../modules/acompanhamentos` | o ciclo (`SituacaoDoAcompanhamento`) e a porta `CobrancaDoAcompanhamento` |
| `services/frontend/src/features/pagamentos` | tipos, chamadas, rótulos, `usePagamentoAoVivo` e as duas páginas de volta |

## As rotas (no vocabulário do contrato)

O acompanhamento tem um endereço só para o profissional e para o paciente, como no resto
do contrato; quem pede decide o que vem.

| Rota | Quem | O quê |
|---|---|---|
| `GET /api/clinicas/{id}/conta-de-recebimento` | equipe | `{disponivel, conectada, detalhe}`; o detalhe só para o responsável |
| `POST /api/clinicas/{id}/conta-de-recebimento/autorizacao` | responsável | a URL do OAuth do Mercado Pago |
| `DELETE /api/clinicas/{id}/conta-de-recebimento` | responsável | desconectar (recusado com cobrança aberta) |
| `POST /api/pagamentos/mercadopago/conexao` | responsável | concluir a conexão com `codigo` e `estado` (a clínica vem do estado assinado) |
| `GET /api/clinicas/{id}/pagamentos` | responsável | a lista paginada (`Pagina`) da clínica |
| `GET /api/acompanhamentos/{id}/pagamento` | paciente ou equipe | o do paciente (`MeuPagamento`, com o link enquanto há o que pagar) ou o da clínica (`PagamentoDaClinica`); 204 sem cobrança |
| `POST /api/acompanhamentos/{id}/pagamento/recebido-por-fora` | quem vê o acompanhamento | PAG-A08 |
| `POST /api/acompanhamentos/{id}/pagamento/reembolso` | responsável | PAG-A09, PAG-A10 |
| `GET /api/me/pagamentos` | paciente | os dele |
| `POST /api/pagamentos/{id}/conciliacao` | paciente | a volta do Checkout Pro e o "Já paguei" |
| `POST /api/webhooks/mercadopago` | aberto | o aviso; só dispara a consulta (`SecurityConfig`) |

## Desvios da spec e do plano, aprovados pelo grupo e pelo Lucas (20/10/2026)

1. **Mercado Pago de verdade, em sandbox, e não o gateway simulado** (PAG-04, PAG-Q1).
   `MERCADOPAGO_TESTE=true` usa credenciais de teste: nenhum dinheiro circula. A demo
   (`?demo=`) continua com um gateway simulado no navegador.
2. **A conta de recebimento é a conta do Mercado Pago da clínica, conectada por OAuth**, e
   não titular, documento e chave Pix (PAG-Q4).
3. **A ordem dos planos foi invertida**: pagamentos veio antes de assinaturas. A porta
   `GatewayDePagamento` nasceu em `pagamentos`, e **quem fizer assinaturas deve
   reaproveitá-la**.
4. **Tempo real por consulta periódica**, e não STOMP: `usePagamentoAoVivo` relê o
   pagamento a cada 15 segundos enquanto há resposta do Mercado Pago a caminho.
5. **No histórico, quem agiu pode não ter vínculo de equipe**: "Mercado Pago confirmou o
   pagamento de R$ 150,00, e começou Joelho" e "ClinPlaY cancelou, por falta de pagamento
   em 7 dias, Joelho" (`HistoricoService.registrarSemEquipe`). A cobrança criada não gera
   evento próprio.
6. **Pago ou recebido por fora, o acompanhamento começa no dia do pagamento**
   (`Acompanhamento.ativar`): é dali que o intervalo dos exercícios conta.

## O ciclo

Revisto em 22/10/2026 (ACO-L1): não há mais proposta nem aceite (ver `convites.md`).

| Acompanhamento | Pagamento | Como chega lá |
|---|---|---|
| `AGUARDANDO_PACIENTE` | (nenhum) | criado para quem não tem conta; anda quando o convite é aceito |
| `ATIVO` | (nenhum) | criado sem preço para quem tem conta, ou convite aceito sem preço (PAG-A01) |
| `AGUARDANDO_PAGAMENTO` | (nenhum) | criado com preço para quem tem conta, ou convite aceito com preço; `aguardando_desde` marca o começo dos 7 dias; com preço, só se a clínica tem conta conectada (PAG-A02) |
| `AGUARDANDO_PAGAMENTO` | `PENDENTE` | o paciente tocou em "Pagar" (`POST /api/acompanhamentos/{id}/pagamento`, PAG-A11): a cobrança nasce aqui, com o prazo contado da espera; tocar de novo devolve a mesma |
| `CANCELADO` | (nenhum) | 7 dias de espera sem cobrança aberta (`cancelarEsperaVencida`, no mesmo expirador) |
| `ATIVO` | `PAGO` | o Mercado Pago confirma (PAG-A04), ou o profissional marca "recebido por fora" (PAG-A08) |
| `CANCELADO` | `EXPIRADO` | 7 dias sem pagamento (PAG-A07), pelo `ExpiradorDeCobrancas` de hora em hora |
| `FINALIZADO` | `REEMBOLSADO` | o responsável reembolsa e o Mercado Pago confirma (PAG-A10) |

## As regras que atravessam o módulo

- **O clique não escreve o estado final.** "Pago" e "reembolsado" só valem quando o Mercado
  Pago confirma, numa consulta feita com a credencial da clínica (PAG-A03). O aviso, a URL
  de volta do paciente e o "Já paguei" só DISPARAM a consulta; nenhum deles é fonte da
  verdade.
- **Toda transição trava e RELÊ a linha** (`find` + `refresh` com `PESSIMISTIC_WRITE`). Um
  `select ... for update` sozinho devolve a instância que já está na sessão, com o estado de
  antes da espera, e o lock não protegeria nada.
- **Repetir não tem efeito** (PAG-A05): o mesmo pagamento do gateway já registrado é ignorado.
- **O dinheiro vai para a conta da cobrança, e para nenhuma outra** (PAG-A06): o pagamento
  cujo recebedor (`collector_id`) não é a conta gravada na cobrança não ativa nada, nem o de
  valor diferente do cobrado. A cobrança guarda a conta que valia quando nasceu.
- **Antes de expirar, pergunta ao Mercado Pago**: o aviso pode ter se perdido, e cancelar
  um acompanhamento pago é o pior erro possível. Gateway fora do ar adia a expiração por até
  um dia.
- **Pagamento que chega quando não era mais esperado** (depois do prazo, ou depois de um
  "recebido por fora") não ressuscita o acompanhamento, mas fica registrado
  (`recebidoForaDoFluxo`), vai para o histórico e pode ser devolvido pelo reembolso.

## O que o primeiro teste de ponta a ponta revelou (20/10/2026)

O paciente pagou, a tela disse que não, e ele pagou DE NOVO. Duas causas, as duas corrigidas:

1. **`/v1/payments/search` não enxerga os pagamentos do Checkout Pro em marketplace.** Com o
   token da clínica, a busca voltava vazia mesmo sem filtro, enquanto as *merchant orders*
   da preferência listavam os dois pagamentos aprovados, e `GET /v1/payments/{id}` devolvia
   cada um com recebedor e valor certos. A busca por referência passou a ir pelas merchant
   orders (`MercadoPagoGateway.pagamentosDaReferencia`), com a busca antiga só como
   alternativa. Conferido contra a API real antes de entrar.
2. **A página do Checkout Pro aceita mais de um pagamento.** Agora ela é fechada assim que o
   primeiro é confirmado, e o pagamento A MAIS que mesmo assim chegar fica registrado
   (`pagamentosExcedentes`, os ids no Mercado Pago), entra no histórico uma vez só e aparece
   no cartão de pagamento como "Pago mais de uma vez". A devolução do excedente é pelo
   painel do Mercado Pago da clínica.

## Mercado Pago: o que não é óbvio

- **API de Preferences, e não Orders.** O Checkout Pro é a página do Mercado Pago (Pix e
  cartão), e o servidor nunca toca em dado de cartão (PAG-P1).
- **O `redirect_uri` do OAuth é FIXO e não aceita `localhost`.** Ele precisa ser idêntico,
  caractere por caractere, ao cadastrado na aplicação e a `MERCADOPAGO_REDIRECT_URI`. A
  clínica viaja no `state`, que é assinado (HMAC com chave derivada da de cifra), vence em
  15 minutos e só vale para quem o emitiu: é a defesa contra CSRF na conexão, sem a qual
  alguém faria o dinheiro de uma clínica cair na própria conta.
- **Os tokens das clínicas só entram no banco cifrados** (AES-256-GCM, `CifraDeTokens`,
  chave em `PAGAMENTOS_CHAVE_CIFRA`). Trocar a chave obriga as clínicas a reconectar.
- **O `refresh_token` rotaciona.** A renovação trava E relê a conta: duas renovações em
  paralelo fariam a segunda usar um token já trocado e revogar uma conta válida.
- **O aviso (webhook) só chega a uma URL https pública** (`BACKEND_URL_PUBLICA`). Sem ela, o
  resultado chega pela volta do paciente (`/pagamentos/retorno`), pelo "Já paguei" e pelo
  expirador, que roda de hora em hora. A assinatura `x-signature` é conferida quando vem,
  mas é a SEGUNDA camada: o aviso só dispara uma consulta, e um aviso que não aponta para
  cobrança nossa é descartado sem chamar o Mercado Pago.
- **A volta do paciente** é `FRONTEND_URL/pagamentos/retorno`. Se o Mercado Pago recusar
  `localhost` ali, `PAGAMENTOS_URL_RETORNO` aponta para uma página pública que repasse.

## Como montar o ambiente de teste

1. Na sua conta do Mercado Pago, em **Contas de teste**, crie três contas, todas do Brasil:
   **marketplace** (o ClinPlaY), **vendedor** (a clínica) e **comprador** (o paciente).
   Anote usuário e senha de cada uma.
2. Entre com a conta **marketplace** e crie a aplicação: Checkout Pro, modelo marketplace,
   **API de Preferences**. O site pedido pode ser a página do item 3.
3. Publique no GitHub Pages uma página que repasse para o `localhost`:
   ```html
   <!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer">
   <script>location.replace('http://localhost:5173/mercadopago/retorno' + location.search);</script>
   ```
   e cadastre o endereço dela (com a barra final) como URL de redirecionamento.
4. No `docker/.env`, sem comentário depois do valor (o `#` entra no valor):
   `MERCADOPAGO_CLIENT_ID` e `MERCADOPAGO_CLIENT_SECRET` (das "Credenciais de produção" da
   aplicação; nunca o Access Token de uma conta), `MERCADOPAGO_REDIRECT_URI`,
   `MERCADOPAGO_TESTE=true` e `PAGAMENTOS_CHAVE_CIFRA` (`openssl rand -base64 32`).
5. No ClinPlaY: o dono conecta a conta em Pagamentos (menu do painel) entrando com a conta
   **vendedor**; o profissional propõe um acompanhamento com valor; o paciente aceita e paga
   entrando com a conta **comprador**. Use duas janelas (uma anônima), senão o login do
   Mercado Pago de uma conta atropela o da outra.

## As telas (fatia 8, 20/10/2026)

Refeitas no nosso design system a partir das do Isaias (`CartaoPagamento`,
`RespostaDoPaciente`, `RecebimentosPage` e as duas voltas). A lógica pura dele veio inteira
para `features/pagamentos` (`rotulos.ts` com o teste, `usePagamentoAoVivo`).

| Quem | Onde | O quê |
|---|---|---|
| Profissional | `NovoAcompanhamento` | "Preço (opcional)" em `CampoNumerico` R$, só quando a clínica tem conta conectada; sem conta, uma frase diz que o responsável conecta em Pagamentos |
| Profissional | acompanhamento no painel (`PagamentoNoPainel`) | situação (`EtiquetaDoPagamento`), valor, prazo ou quando foi pago, como; "Recebi por fora" e, para o responsável, "Reembolsar", as duas confirmando em `Dialogo` (dinheiro merece um segundo ato) |
| Paciente | resposta à proposta | o preço na frase; o botão vira "Aceitar" quando há preço |
| Paciente | acompanhamento (`PagamentoDoPaciente`) | "Falta pagar R$ X", o prazo, "Pagar" (a tecla 3D, sozinha) e "Já paguei" (link, que só pede a conferência); depois, o comprovante, o reembolso ou o prazo vencido |
| Paciente | início | o que espera pagamento entra em "Aguardando você", com o cartão dizendo "Falta pagar" |
| Paciente | `/pagamentos/retorno` | a volta do Checkout Pro: confere UMA vez (a `ref` trava o StrictMode) e leva ao acompanhamento |
| Responsável | item **Pagamentos** (`payments`, a cédula; antes "Recebimentos", só com o cargo de responsável) | conta conectada no molde dos detalhes (ficha com a conta mascarada, desde quando e o ambiente), "Trocar de conta" e "Desconectar" (com `Dialogo`); sem conta, "Conectar Mercado Pago" é a tecla 3D; a lista é uma TABELA (paciente, data, situação, valor) com busca e filtro de situação no console (valem para a página carregada) e `Paginacao`; a conta, "Trocar de conta" e "Desconectar" ficam num pop-up do botão "Conta" (pedido do Lucas, 21/10/2026) |
| Responsável | `/mercadopago/retorno` | a volta do OAuth: envia `codigo` e `estado` UMA vez e leva a Pagamentos com o aviso |

- **Nomes do menu (21/10/2026, pedido do Lucas).** O que os pacientes pagaram é "Pagamentos"
  (ícone `payments`, a cédula); a folha passou a ser "Financeiro" (`account_balance`, o banco),
  e Contratos ganhou o selo (`verified`). A página usa `BarraDaAba`, como as outras abas.
- **Só o pagamento é relido a cada 15 segundos**, nunca o acompanhamento inteiro: quando a
  situação do pagamento muda (o Mercado Pago confirmou, a cobrança venceu), a tela relê o
  acompanhamento uma vez, por efeito, e os exercícios liberados aparecem.
- **Na demo, a página do Mercado Pago é pulada.** O gateway simulado
  (`lib/demo/servidor.ts`, "As rotas de pagamento") devolve um link interno para a volta, e
  a conferência confirma; a autorização da conta também volta direto. As contas e as
  cobranças moram no mundo da demo (`contasDeRecebimento`, `pagamentos`), que os perfis
  compartilham: o que a Marina paga, o Rafael vê. Link interno vai pelo roteador, porque a
  recarga de página recriaria o mundo e perderia a cobrança. A Movimento começa com a conta
  conectada, o ombro do Jorge pago e a proposta do quadril da Marina com preço.

- **Custo medido** (`vite build`, só o que está commitado): entrada JS 87,57 → 88,01 kB
  gzip desde o commit anterior a este trabalho (`2f69121`), que é o registro das rotas novas
  (estatísticas, recebimentos e as duas voltas) e dos itens de menu; entrada CSS
  inalterada (15,20 kB). Cada tela nova é pedaço próprio.

## Testes

- `PagamentoServiceTest` (28): as regras, com os ids de critério (PAG-A01 a A10) nos nomes,
  e os dois casos do primeiro teste de ponta a ponta.
- `MercadoPagoGatewayTest`, `CifraEEstadoTest` e `AssinaturaDoAvisoTest`: o formato das
  chamadas, a cifra, o estado do OAuth e a assinatura do aviso.
- `PagamentosIT` (4): o fluxo pelas rotas do contrato contra o Postgres do Testcontainers,
  com o gateway dublê: preço com conta conectada, aceite esperando o pagamento, o aviso
  de pago entrando pelo webhook sem token, recebido por fora, reembolso só do responsável
  e o aviso desconhecido descartado sem chamar o Mercado Pago.

## Pendências

- Devolver o excedente pela própria plataforma (hoje é pelo painel do Mercado Pago).
- A marca de conta revogada só fica gravada se a operação que a descobriu for confirmada.
- CPF do paciente na hora de pagar, se o Mercado Pago passar a exigir (PAG-Q7).
- O ponta a ponta com o Mercado Pago de verdade (sandbox) não foi refeito aqui depois da
  porta: depende das credenciais de teste no `docker/.env`.
