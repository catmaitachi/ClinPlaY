import { Suspense, lazy } from 'react';
import type { ComponentProps } from 'react';
import type { RecorteAvatar } from './RecorteAvatar';

const Recorte = lazy(() =>
  import('./RecorteAvatar').then((m) => ({ default: m.RecorteAvatar })),
);

/**
 * O `RecorteAvatar`, carregado só quando há foto para recortar.
 *
 * ---- Por que sob demanda ----
 *
 * O diálogo (mais a matemática do recorte) custa cerca de 4 kB gzip, e ele não
 * existe até alguém ESCOLHER um arquivo — um ato deliberado, que a maior parte
 * de quem abre o cadastro não pratica. Importado direto, ele caía no pedaço
 * compartilhado entre o cartão da landing e o perfil, e passava a ser baixado
 * por quem só quer criar a conta sem foto.
 *
 * É a mesma decisão que o `AuthSection` toma com o `AuthCard`, pelo mesmo
 * motivo: o que não é necessário para a primeira tela não entra no caminho dela.
 *
 * ---- Sem esqueleto no `fallback`, e é de propósito ----
 *
 * Esqueleto promete a FORMA do que vem, e o que vem aqui é um diálogo que cobre
 * a tela: desenhar a silhueta dele por alguns milissegundos seria um lampejo de
 * uma caixa que ninguém pediu. O pedaço é pequeno e chega depois de um clique,
 * numa aba que já baixou o aplicativo inteiro. Enquanto ele não chega, a tela
 * fica exatamente como estava.
 *
 * ---- Existe para ter UM lugar ----
 *
 * Os dois donos (o disco do cadastro e o avatar de `/perfil`) montam esta peça,
 * não o `lazy` cru. Com o `lazy()` escrito nos dois, uma correção no `fallback`
 * ou na fronteira do pedaço precisaria ser lembrada em dois arquivos.
 */
export function RecorteAvatarSobDemanda(props: ComponentProps<typeof RecorteAvatar>) {
  return (
    <Suspense fallback={null}>
      <Recorte {...props} />
    </Suspense>
  );
}
