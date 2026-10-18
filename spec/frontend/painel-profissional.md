# Painel do profissional

Decisão F12 (18/10/2026). O Lucas achou o painel antigo ruim de usar: uma lista
de clínicas, depois a clínica com abas, e cada ação a vários cliques. O desenho
pedido é o do notebook do hero da landing.

## O que é

O profissional trabalha sempre DENTRO de uma clínica. Desktop primeiro, porque é
onde o trabalho clínico acontece, e adaptado ao celular.

```
┌──────────────────────────────────────────────────────────────┐
│ ClinPlaY                        [♛ Clínica Movimento ⌄] (RM) │
├────────────┬────────────────────────────────┬────────────────┤
│ Pacientes 5│ Pacientes      5 pedem atenção │ Pedidos  2     │
│ Agenda    1│ Pedem sua atenção              │ Consultas hoje │
│ Exercícios │ [EF Eduardo ▬▬▬|  67% 4 novos  │ Feito em casa  │
│ Equipe     │            [Ver feedback]]     │  • agora ...   │
│ Histórico  │ Em andamento ...               │                │
│ Clínica    │ Encerrados ⌄                   │                │
│ Modo seguro│                                │                │
│ Recolher   │                                │                │
└────────────┴────────────────────────────────┴────────────────┘
```

- **Cabeçalho:** a marca; à direita, alinhados a ela, o seletor de clínica (ícone
  do cargo, nome, cargo, ponto quando OUTRA clínica pede atenção) e o retrato.
  O seletor lista as clínicas com o que pede atenção em cada uma e termina em
  "Criar uma clínica" e "Entrar em uma clínica". Trocar mantém a seção.
- **Menu lateral:** só o que o cargo libera; o que não é permitido some. Pacientes
  e Agenda sempre; Exercícios, Equipe, Histórico e Clínica conforme o cargo. No pé,
  o modo seguro e "Recolher menu" (só ícones, lembrado no navegador). Entre 60rem
  e 75rem de largura o menu já nasce recolhido.
- **Conteúdo:** a clínica abre em **Pacientes**, em três blocos: "Pedem sua
  atenção" (feedback não lido, consulta por marcar, atrás do previsto, nessa
  ordem), "Em andamento" (consulta mais próxima primeiro) e "Encerrados", fechado.
  Cada linha mostra a barra até a consulta com a marca do esperado hoje, o motivo
  e a ação do momento, que abre DENTRO da linha: "Ver feedback" (lê e marca como
  visto) ou "Marcar consulta" (dia e horário). Resolvida, a linha desliza para o
  bloco certo. A linha inteira leva ao acompanhamento, que abre no meio sem tirar
  o menu nem o trilho.
- **Trilho ao vivo:** discreto, texto pequeno e sem cartões. Pedidos para entrar
  (aprovar e recusar ali, para quem tem a permissão), consultas de hoje e "Feito
  em casa": o que os pacientes acabaram de fazer, com o que chega novo aceso por
  um instante e anunciado ao leitor de tela.
- **Celular:** abas embaixo (Pacientes, Agenda, Ao vivo, Mais). "Ao vivo" é o
  trilho; "Mais" tem o resto do menu e o modo seguro. O seletor fica no cabeçalho.
- **Sem clínica:** o início mostra as duas portas, criar ou entrar.

## Endereços

`/clinicas/{id}/pacientes`, `/pacientes/{acompanhamentoId}`, `/agenda`,
`/exercicios`, `/equipe`, `/historico`, `/clinica` e `/ao-vivo`. `/dashboard`
do profissional leva à última clínica aberta neste navegador, ou à primeira.
`/clinicas/nova` e `/clinicas/procurar` ficam fora do painel, na casca comum.

## Contrato

Endpoints dos planos 03 e 07 que o painel usa (a API de demonstração responde a
todos): `GET /api/me/clinicas`, `GET /api/clinicas/{id}/painel`,
`GET /api/clinicas/{id}/ao-vivo`, `POST /api/clinicas/{id}/solicitacoes/{sid}/aprovar|recusar`,
`POST /api/feedbacks/{id}/visto`, `POST /api/clinicas/{id}/agenda/consultas`,
`POST /api/clinicas`, `GET /api/clinicas/busca?q=`, `POST /api/vinculos/solicitacoes`
e `GET /api/me/solicitacoes`. Formatos em `features/clinicas/types.ts`.

## Fora desta entrega

Prescrever, convidar, editar permissões e dados da clínica, remarcar e cancelar
consulta, e a lista de todos os pacientes da clínica para quem tem a permissão
(hoje a lista é a dos acompanhamentos do próprio profissional).
