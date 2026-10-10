import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { FormularioUsuario } from '../FormularioUsuario/FormularioUsuario';
import type { useUsuariosAdmin } from '../../hooks/useUsuariosAdmin';
import type { Perfil } from '../../../auth/types';
import styles from './PainelUsuario.module.css';

type Props = { gestao: ReturnType<typeof useUsuariosAdmin> };
export function PainelUsuario({ gestao }: Props) {
  const { aberto, usuario, detalhe, acao, abrir, salvar, podeGerenciar, confirmando, setConfirmando, excluir } = gestao;
  return aberto ? <section className={styles.painel} aria-label="Cadastro do usuário">
        <div className={styles.cabecalho}><h2 className={styles.titulo}>{aberto === 'novo' ? 'Nova conta' : usuario?.nome ?? 'Carregando cadastro…'}</h2><Button inline variant="ghost" onClick={() => abrir(null)} disabled={acao.enviando}>Fechar cadastro</Button></div>
        {detalhe.erro && <Callout tom="erro" role="alert">{detalhe.erro} <Button variant="ghost" inline onClick={detalhe.recarregar}>Tentar novamente</Button></Callout>}
        {(aberto === 'novo' || usuario) && <FormularioUsuario key={aberto} usuario={usuario} enviando={acao.enviando} onSalvar={(email, dados) => void salvar(email, dados)} />}
        {podeGerenciar && usuario && <AcoesConta gestao={gestao} usuario={usuario} />}
        {podeGerenciar && usuario && confirmando && <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${usuario.nome}`}>
          <p>Excluir a conta de <strong>{usuario.nome}</strong>? O acesso será encerrado e a conta sairá das listagens. Esta ação não pode ser desfeita no painel.</p>
          <div className={styles.acoes}><Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void excluir()}>Confirmar exclusão</Button><Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(false)}>Cancelar</Button></div>
        </div>}
      </section> : null;
}

function AcoesConta({ gestao, usuario }: Props & { usuario: Perfil }) {
  const { acao, mudarStatus, consulta, recuperarSenha, setConfirmando } = gestao;
  return <div className={styles.acoes}>
          {usuario.status !== 'ATIVO' && <Button inline variant="secondary" disabled={acao.enviando} onClick={() => void mudarStatus('ATIVO')}>{usuario.desabilitadoEm ? 'Reativar conta' : 'Aprovar e ativar'}</Button>}
          {usuario.status === 'ATIVO' && <Button inline variant="secondary" disabled={acao.enviando} onClick={() => void mudarStatus('INATIVO')}>Desativar acesso</Button>}
          {usuario.status !== 'BLOQUEADO' && <Button inline variant="secondary" disabled={acao.enviando} onClick={() => void mudarStatus('BLOQUEADO')}>Bloquear acesso</Button>}
          <Button inline variant="secondary" disabled={acao.enviando || !consulta.dados?.credenciaisConfiguradas} onClick={() => void recuperarSenha()}>Enviar recuperação de senha</Button>
          <Button inline variant="ghost" className={styles.perigo} disabled={acao.enviando} onClick={() => setConfirmando(true)}>Excluir conta</Button>
        </div>;
}
