# Frontend: landing

Estado: construída e aprovada pelo Lucas em 17/10/2026. Substitui a direção
"A contagem" (ver "Histórico" no fim). `[D:F7]`

A landing não é um módulo do sistema: não tem entidade, regra de negócio nem
rota de API. É uma superfície do frontend, e por isso mora aqui e não em
`modulos/`. As marcas `[T]`, `[D:x]` e `[R:x]` são as de [../README.md](../README.md).
A linguagem visual que ela estabeleceu vale para o produto inteiro e está em
[identidade-visual.md](identidade-visual.md).

## Objetivo

Apresentar o ClinPlaY a quem decide adotá-lo como **o CRM da clínica de
fisioterapia**, e levá-lo a criar a conta de profissional. O título do hero diz
isso com essas palavras; o exercício em casa como jogo é o diferencial que vem
logo depois. `[D:LAN-Q1]` `[D:LAN-Q2]` `[D:F7]` `[D:S-L1]`

## Público

Profissionais e responsáveis por clínicas, de 40 anos ou mais. `[D:LAN-Q1]` O
visitante é o ator Visitante de [../00-sistema.md](../00-sistema.md).

## Requisitos

| Id | Requisito | Origem |
|---|---|---|
| LAN-01 | A landing vive no frontend do produto e é carregada sob demanda, sem pesar no pacote inicial das telas do sistema | `[D:LAN-Q3]` `[D:F2]` |
| LAN-02 | O tom é profissional com detalhes de gamificação, minimalista, com pouco texto, ícones e respiro | `[T]` `[D:F8]` |
| LAN-03 | Toda referência externa é adaptada ao projeto, não instalada | `[D:LAN-Q3]` |
| LAN-04 | A ação principal é Criar conta, no cabeçalho e na seção de cadastro que fecha a página. O cartão cadastra só profissional; o paciente entra pelo link que o profissional envia | `[D:LAN-Q2]` `[D:F7]` |
| LAN-09 | O hero tem uma tecla 3D, "Ver demonstração", que abre a [demonstração](demo.md) | `[D:F10]` |
| LAN-05 | O que a página mostra do sistema são mocks com o esboço das telas, cada um numa lista interna de pendências para ser trocado quando a tela real existir | `[D:LAN-Q4]` `[D:F7]` |
| LAN-06 | Nenhuma métrica, depoimento, preço ou logotipo de cliente enquanto não existirem de verdade | (regra R12) `[D:F5]` |

## Sequência

`[D:F7]`

| # | Trecho | O que mostra |
|---|---|---|
| 1 | Hero | Título (o CRM da clínica de fisioterapia), uma frase, a tecla "Ver demonstração" e o notebook com o painel da clínica |
| 2 | A clínica | A trilha de passos: montar a equipe e aprovar os pacientes, organizar a agenda, acompanhar pelo histórico |
| 3 | O profissional | Prescrição, retorno do paciente e modo seguro |
| 4 | O paciente | O exercício como jogo, a sequência de dias e o envio do link ao paciente |
| 5 | Cadastro | Criar conta e Entrar no mesmo cartão; "É paciente?" leva a `/paciente` |
| 6 | Rodapé | Direito autoral, Privacidade, Termos e a marca como marca d'água |

Os trechos 2 a 4 dividem uma faixa verde contínua, sem costura entre eles.

## Mocks e pendências

`[D:LAN-Q4]` `[D:F7]`

- Os mocks não levam etiqueta visível: o Lucas preferiu a tela limpa
  (17/10/2026). O que impede um número de demonstração de passar por real é a
  regra de não haver número agregado: o mock mostra um paciente de exemplo, nunca
  um resultado do produto.
- Todo mock e tudo o que é provisório consta numa lista única de pendências no
  código da landing, com o que é e pelo que deve ser trocado. O visitante não a
  vê.

## Critérios de aceite

Cada critério tem um id, e o teste que o cobre cita esse id. Os critérios
LAN-A01 a LAN-A05 eram da prévia de "A contagem" e saíram com ela; a prévia do
minijogo vive em [../modulos/minijogos.md](../modulos/minijogos.md).

- **LAN-A06** Com transparência reduzida, nenhuma superfície da página é translúcida.
- **LAN-A07** Todo título animado é texto real, lido uma vez só por leitor de tela.
- **LAN-A08** Todo texto tem contraste de pelo menos 4,5:1, e todo alvo de toque tem pelo
  menos 44px.
- **LAN-A09** O `package.json` do frontend não tem biblioteca de animação, 3D ou gráfico.
- **LAN-A10** O código da landing sai num arquivo separado do pacote inicial.
- **LAN-A11** Todo mock da página consta na lista de pendências.
- **LAN-A12** Com movimento reduzido, nada se move em laço e toda seção aparece no estado final.

## Situação no código

Medida em 17/10/2026. A landing está em `services/frontend/src/features/landing`,
documentada em `docs/claude/landing.md`. Ela ainda entra no pacote de entrada
(LAN-01 e LAN-A10 em aberto, divergência D16 do plano mestre) e não tem a lista de
pendências (LAN-A11). O plano é o de
[landing](../../docs/superpowers/plans/2026-10-17-13-landing.md).

## Histórico

A direção "A contagem" (`[D:LAN-Q5]`, 10/10/2026) abria com o minijogo Bolha
rodando, campos inteiros de cor, vidro líquido, 3D por lente própria e um motor
de animação em TypeScript. Ela existe só como protótipo do primeiro trecho, em
`docs/referencias/prototipo-landing/`. Em 17/10/2026 o Lucas aprovou a landing
construída no produto no lugar dela `[D:F7]`; as decisões por delegação LAN-P1 a
LAN-P9 e os critérios LAN-A01 a LAN-A05 deixaram de valer. LAN-P10 (este arquivo
fora do mapa de módulos) e LAN-P11 (teste com o executor do Node) continuam.
