# Mensagens: e-mail, WhatsApp e contato confirmado

Decisão do Lucas em 22/10/2026 (`NOT-L1` em `spec/modulos/notificacoes.md`). Leia antes de
mandar qualquer mensagem a alguém, de mexer no convite ou no telefone do perfil.

## O serviço

Uma porta só, `mensagens.publico.Mensageiro`, com três usos:

| Método | Para quem | Contato |
|---|---|---|
| `enviarConvite` | quem ainda não tem conta | o que a clínica digitou, sem confirmação |
| `confirmarContato` | o próprio contato que se confirma (o código do telefone) | o informado, sem confirmação |
| `notificar` | quem tem conta | **só os confirmados**: `email_confirmado_em` e `telefone_confirmado_em` |

A regra do contato confirmado mora num lugar só, `MensageiroPelosCanais.notificar`. Os três
são síncronos, nunca lançam por falha de envio e devolvem `ResultadoDoEnvio` (os canais que
saíram e, por canal, a falha). Quem chama decide se roda em segundo plano: o convite roda
depois do commit (`EnvioDeConvites`, ver `convites.md`).

Uma `Mensagem` leva assunto, texto, link e, para o WhatsApp, o modelo e os parâmetros na
ordem do corpo do modelo: a Meta só deixa a empresa escrever primeiro por modelo aprovado.

## Os canais

Os dois usam `RestClient`, sem SDK, com prazo curto (5 s para conectar, 15 s para ler), e
viram `FalhaNoCanal` quando o provedor recusa ou não responde. Um canal falhar não impede o
outro.

- **`CanalDeEmail`** (Resend, `POST https://api.resend.com/emails`): texto e HTML simples (o
  texto escapado e o link como botão verde). `RESEND_API_KEY`, `MENSAGENS_REMETENTE` (de
  domínio verificado no Resend).
- **`CanalDeWhatsApp`** (Meta Cloud API, `POST https://graph.facebook.com/{versão}/{phone_number_id}/messages`):
  mensagem de modelo, número só com dígitos e o 55 do Brasil. O modelo do código é da
  categoria "autenticação", que tem o botão "copiar código"; a Meta exige o código também
  como parâmetro do botão, e o canal o põe quando o modelo é o `WHATSAPP_MODELO_CODIGO`.
  Variáveis: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERSAO_API` (v21.0),
  `WHATSAPP_IDIOMA` (pt_BR), `WHATSAPP_MODELO_CONVITE`, `WHATSAPP_MODELO_CODIGO`.

**Sem a configuração de um canal**, ele fica desligado: o `MensageiroPelosCanais` anota no
log o assunto e o texto da mensagem e põe "canal não configurado" nas falhas. Em
desenvolvimento é assim que se lê o link do convite e o código do telefone. Em produção os
dois canais precisam estar configurados, ou o código do telefone aparece no log.

### Ligar os canais

1. **Resend**: criar a conta, verificar o domínio do remetente (registros DNS) e gerar uma
   chave de API.
2. **Meta**: um app no Meta for Developers com o produto WhatsApp, uma conta do WhatsApp
   Business com um número, um usuário do sistema com token permanente, e dois modelos
   aprovados em pt_BR:
   - `convite_clinplay` (categoria utilidade): corpo com `{{1}}` = nome da clínica e
     `{{2}}` = link do convite.
   - `codigo_clinplay` (categoria autenticação, com o botão de copiar código): `{{1}}` = código.

## Contato confirmado

Migration `V11__contato_confirmado.sql`: `usuarios.email_confirmado_em` e
`usuarios.telefone_confirmado_em`, mais a tabela `codigos_de_telefone`.

- **E-mail.** O GoTrue só abre sessão com o e-mail confirmado (o código do cadastro) e só
  troca o e-mail do token depois de confirmar o novo, então o perfil nasce com
  `email_confirmado_em` e o `sincronizarEmail` o renova na troca. A V11 preenche quem já
  existia a partir do `auth.users.email_confirmed_at`, só LENDO o schema `auth`, e só se a
  coluna existir (o banco de teste tem um `auth.users` reduzido).
- **Telefone.** `ConfirmacaoDoTelefone`: `POST /api/me/telefone/codigo` gera 6 dígitos,
  guarda o hash (SHA-256 com o id da conta), manda pelo WhatsApp e responde
  `{enviado, validoAte, reenviarApos}`; `POST /api/me/telefone/confirmar {codigo}` confere e
  devolve o perfil. O código vale 10 minutos, aceita 5 erros, só confirma o número para o
  qual foi, e pedir de novo espera 60 segundos e vale 5 vezes em 24 horas. O erro de código
  grava a tentativa (`noRollbackFor`). Trocar o telefone no perfil desconfirma; mudar só a
  máscara não.
- `GET /api/me` diz `emailConfirmado` e `telefoneConfirmado`.

## Frontend

No perfil (`DadosPessoais`), o `CampoLeitura` ganhou `estado`: o e-mail mostra
"Confirmado"; o telefone mostra o `ConfirmarTelefone`, que é o selo "Confirmado" ou "Não
confirmado" com a pílula "Confirmar". Ela abre um `Dialogo` que pede o código ao abrir,
diz para onde foi, tem o campo com `autocomplete="one-time-code"` e "Pedir outro" com
contagem regressiva. Na demo nada chega a celular nenhum: o código é `123456`, e a janela
diz isso (`codigoDaDemo`, só da demo).

## Testes

`CanaisTest` (o que vai ao Resend e à Meta, com `MockRestServiceServer`),
`MensageiroPelosCanaisTest` (NOT-A10, NOT-A11, falha por canal), `ConfirmacaoDoTelefoneIT`
(NOT-A12, NOT-A13, reenvio) e o teste da demo em `servidor.test.ts`.
