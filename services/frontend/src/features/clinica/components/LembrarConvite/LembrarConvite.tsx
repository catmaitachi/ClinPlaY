import { useEffect } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { useAuth } from '../../../auth/useAuth';
import { lembrarConvite } from '../../convitePendente';

/**
 * Rota-mãe de `/convite/:codigo`, por FORA do `ProtectedRoute`: é a única chance de
 * anotar o código antes de o funil levar a pessoa para o login, o cadastro ou a
 * confirmação de e-mail, caminhos que terminam todos no `/dashboard`, que o retoma.
 *
 * Só anota quando o funil VAI desviar (as mesmas condições do `ProtectedRoute`). Com a
 * conta pronta, a tela do convite abre direto e apaga a anotação; e como os efeitos do
 * filho rodam antes dos do pai, anotar sempre regravaria o código logo depois de a tela
 * consumi-lo, e o dashboard voltaria ao convite para sempre.
 */
export function LembrarConvite() {
  const { codigo = '' } = useParams();
  const { session, usuario, loading, emailConfirmado } = useAuth();
  const vaiDesviar = !session || !emailConfirmado || !usuario || usuario.status !== 'ATIVO' || !!usuario.desabilitadoEm;
  useEffect(() => {
    if (!loading && vaiDesviar && codigo) lembrarConvite(codigo);
  }, [loading, vaiDesviar, codigo]);
  return <Outlet />;
}
