# Handoff do documenter, 05/10/2026

Modo Operate, extensão ordinária de `services/frontend/src/features/admin`.
Autoridade preservada: `AGENTS.md`, `services/frontend/src/styles/theme.css`,
estilos globais e componentes UI existentes. Nenhum novo mundo visual ou mudança
de sistema foi aprovado; não foram criados `DESIGN.md` ou `design.json`.

## Evidência conferida

- `routes/index.tsx`: páginas lazy de usuários, cupons e estatísticas sob
  `AuthShell`, `ProtectedRoute` e `AdminLayout`; o layout compartilha a guarda de
  papel, cabeçalho, navegação e introdução antes do `Outlet`.
- `admin.module.css`, `AdminLayout.module.css` e módulos compostos: cores, espaço,
  raios e sombras referenciam tokens; grades `auto-fit` e `minmax`, navegação que
  quebra linha e resumo das células sob container query mantêm o conteúdo mobile.
  O filtro reserva 19rem por coluna, e a barra pode quebrar linha.
- `theme.css`, `global.css`, `Button.module.css`, `fieldStyles.module.css`:
  esmeralda/navy/dourado, Nunito no corpo e Space Grotesk nos títulos; escala
  fluida, tecla 3D primária, campos/painéis inset, leitura flat, foco e alvo de
  toque de 44px herdados. Não foram acrescentadas animações ou dependências.
- `FormularioUsuario`, `PainelUsuario`, `useUsuariosAdmin` e `UsuarioAdminService`:
  consulta, convite, edição, papel, status, bloqueio/ativação, recuperação e
  exclusão lógica. Administrador pode ser criado ou promovido com acesso ativo;
  depois fica somente para consulta, também protegido pelo servidor.
- `FormularioCupom` e `CuponsPage`: CRUD, percentual/valor fixo, datas, planos e
  limites opcionais; sem checkout ou contabilização de usos nesta etapa.
- `EstatisticasPage`: dados da API de usuários por papel, situação e cadastros
  mensais; outras estatísticas são placeholders explícitos.

Capturas inspecionadas: `usuarios-desktop.png`, `usuarios-mobile.png`,
`cupons-desktop.png`, `cupons-mobile.png`, `estatisticas-desktop.png`,
`estatisticas-mobile.png` e `usuarios-filtro-longo-desktop.png`, todas neste
diretório. O rótulo "Desativada pelo usuário" aparece inteiro na captura adicional.
O gráfico mensal conserva rolagem interna no mobile. As capturas usam dados
sintéticos; seus nomes, contas, cupons e números não são métricas reais.

O handoff do reviewer recebido informa revisão completa, único achado de filtro
truncado corrigido e último verdict pass restrito à correção. Esta passagem
documenta o artefato; não amplia esse verdict para cobertura funcional ou medição
nova de contraste.

Verificações finais recebidas do agente principal: lint e build aprovados,
entrada JS de 82,25 kB gzip; React Doctor com 23 achados, sendo 22 preexistentes
e um `try/finally` em `useAdminAcao`, aceito e contido no hook conforme a decisão
vigente. A complexidade de `FormularioUsuario` foi reduzida com
`ConfirmacaoPapel`. Os 31 testes locais do backend passaram, incluindo sete
`AdministracaoIT`. Fixtures HTML/TSX e servidores descartáveis de revisão foram
removidos/encerrados; as capturas persistem. Nenhuma dessas verificações foi
reexecutada pelo documenter.

## Registro atualizado

`docs/claude/admin-e-listas.md` descreve agora o layout/guarda compartilhados,
autocadastro administrativo bloqueado versus convite/promoção ativos, cinco áreas
da home e as três novas páginas. Conselhos permanece na home, clínicas continua
placeholder e estatísticas reais se limitam aos usuários.

## Sistema preservado

1. Paleta: esmeralda para ação, navy/texto semântico e dourado pontual da marca.
2. Tipografia: Nunito no corpo, Space Grotesk nos títulos, escala `--cp-step-*`.
3. Material por função: tecla 3D primária, inset para entrada, flat para leitura.
4. Layout: tokens de espaçamento/raio, grade fluida e adaptação ao contêiner.
5. Interação: controles nativos, foco visível e alvo confortável de 44px.

## Desvios preexistentes não canonizados nem reparados

Conformidade AA global não é afirmada aqui: `AGENTS.md` e a
documentação anterior registram o skip-link branco sobre verde em 3,00:1, e o
estilo global ainda usa esse par. Nunito como fonte única divergiria do código,
que já usa Space Grotesk nos títulos; ambos foram preservados. Há valores crus de
espaçamento/duração em `fieldStyles.module.css` e RGBA em efeitos do botão, além
de imports por barril na landing/ícones e comentários antigos sobre quatro áreas
em `constants.ts`/`AreasAdmin.tsx`. São desvios do sistema e comentários
preexistentes, não regras novas legitimadas por esta extensão; repará-los fica
fora do escopo documental autorizado.
