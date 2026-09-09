/**
 * As quatro áreas da administração.
 *
 * Elas ficam num arquivo de dados, e não espalhadas no JSX, pela mesma regra do
 * conteúdo da landing: revisar um texto ou acrescentar uma área não deve exigir
 * abrir componente.
 *
 * As três que ainda não existem aparecem **visíveis e inertes**, e isso é decisão,
 * não descuido. É a mesma escolha já tomada na zona de risco do perfil: quem chega
 * procurando por "cupons" precisa saber que o lugar dele é aqui e que ainda não
 * chegou. Esconder faria a pessoa procurar no resto do sistema; um card que abre
 * uma tela vazia seria pior que um card apagado.
 */
export type AreaAdmin = {
  id: string;
  titulo: string;
  descricao: string;
  /** Âncora da seção correspondente. Ausente enquanto a área não existe. */
  href?: string;
};

/* Tipado como `readonly AreaAdmin[]`, e não `as const satisfies`: com o `as
   const` o TypeScript infere cada item com o SEU formato exato, e `href` deixa de
   existir nos três que não o têm — o componente perde o campo opcional que é
   justamente o que distingue a área pronta das que ainda não existem. */
export const AREAS_ADMIN: readonly AreaAdmin[] = [
  {
    id: 'conselhos',
    titulo: 'Conselhos',
    descricao: 'Os conselhos regionais que os fisioterapeutas escolhem no cadastro.',
    href: '#conselhos',
  },
  {
    id: 'planos',
    titulo: 'Planos e cupons',
    descricao: 'Assinaturas, preços e os cupons que dão desconto neles.',
  },
  {
    id: 'usuarios',
    titulo: 'Usuários',
    descricao: 'Contas de pacientes, fisioterapeutas e administradores.',
  },
  {
    id: 'clinicas',
    titulo: 'Clínicas',
    descricao: 'As clínicas cadastradas e os profissionais vinculados a cada uma.',
  },
];
