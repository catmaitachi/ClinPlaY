import { useState, type FormEvent } from 'react';
import type { Perfil, StatusConta } from '../../auth/types';
import { alterarStatusUsuario, atualizarUsuario, criarUsuario, excluirUsuario, recuperarSenhaUsuario } from '../api';
import type { PaginaAdmin, PerfilAdminRequest, UsuarioResumo } from '../types';
import { useAdminAcao } from './useAdminAcao';
import { useAdminConsulta } from './useAdminConsulta';

export function useUsuariosAdmin() {
  const [filtros, setFiltros] = useState({ busca: '', papel: '', situacao: '', pagina: 0 });
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const consulta = useAdminConsulta<PaginaAdmin<UsuarioResumo>>(`/api/admin/usuarios?${new URLSearchParams({ ...filtros, pagina: String(filtros.pagina) })}`);
  const detalhe = useAdminConsulta<Perfil>(aberto && aberto !== 'novo' ? `/api/admin/usuarios/${aberto}` : null);
  const acao = useAdminAcao();
  const usuario = aberto === 'novo' ? undefined : detalhe.dados ?? undefined;
  const podeGerenciar = !!usuario && usuario.papel !== 'ADMINISTRADOR';
  function abrir(id: string | null) { setAberto(id); setConfirmando(false); acao.limpar(); detalhe.recarregar(); }
  function buscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setFiltros({ busca: String(d.get('busca') ?? ''), papel: String(d.get('papel') ?? ''), situacao: String(d.get('situacao') ?? ''), pagina: 0 }); abrir(null);
  }
  async function salvar(email: string, dados: PerfilAdminRequest) {
    if (await acao.executar(() => usuario ? atualizarUsuario(usuario.id, dados) : criarUsuario(email, dados), usuario ? 'Cadastro atualizado.' : 'Conta criada. O convite foi enviado por e-mail.')) {
      setAberto(null); consulta.recarregar();
    }
  }
  async function mudarStatus(status: StatusConta) {
    if (!usuario) return;
    if (await acao.executar(() => alterarStatusUsuario(usuario.id, status), 'Situação da conta atualizada.')) { detalhe.recarregar(); consulta.recarregar(); }
  }
  async function excluir() {
    if (!usuario) return;
    if (await acao.executar(() => excluirUsuario(usuario.id), 'Conta excluída.')) {
      setAberto(null); setConfirmando(false); setFiltros({ ...filtros, pagina: 0 }); consulta.recarregar();
    }
  }
  return { filtros, setFiltros, aberto, confirmando, setConfirmando, consulta, detalhe, acao, usuario, podeGerenciar, abrir, buscar, salvar, mudarStatus, excluir, recuperarSenha: () => usuario && acao.executar(() => recuperarSenhaUsuario(usuario.id), 'O e-mail de recuperação foi solicitado.') };
}
