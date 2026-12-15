import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { FormularioUsuario } from '../FormularioUsuario/FormularioUsuario';
import type { useUsuariosAdmin } from '../../hooks/useUsuariosAdmin';
import type { Perfil } from '../../../auth/types';
import styles from './PainelUsuario.module.css';

type Props = { gestao: ReturnType<typeof useUsuariosAdmin> };
export function PainelUsuario({ gestao }: Props) {
  const { aberto, usuario, detalhe, acao, abrir, salvar, podeGerenciar, confirmando, setConfirmando, excluir } = gestao;
  return <Dialogo aberto={aberto !== null} titulo={aberto === 'novo' ? 'Nova conta' : usuario?.nome ?? 'Cadastro'} largura="largo" aoFechar={() => abrir(null)}>
      <div className={styles.painel}>
        {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
        {detalhe.erro && <Callout tom="erro" role="alert">{detalhe.erro} <Button variant="ghost" inline onClick={detalhe.recarregar}>Tentar novamente</Button></Callout>}
        {/* Enquanto o cadastro chega, o formulário em esqueleto, na altura dele: a janela não nasce vazia nem salta. */}
        {aberto !== null && aberto !== 'novo' && !usuario && !detalhe.erro && <div className={styles.esqueleto} role="status" aria-busy="true" aria-label="Carregando o cadastro">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>}
        {(aberto === 'novo' || usuario) && <FormularioUsuario key={aberto} usuario={usuario} enviando={acao.enviando} onSalvar={(email, dados) => void salvar(email, dados)} />}
        {podeGerenciar && usuario && <AcoesConta gestao={gestao} usuario={usuario} />}
        {usuario?.papel === 'ADMINISTRADOR' && usuario.status !== 'ATIVO' && <Callout tom="info">Pedidos de administrador são aprovados ou recusados na visão geral.</Callout>}
        {podeGerenciar && usuario && confirmando && <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${usuario.nome}`}>
          <p>Excluir a conta de <strong>{usuario.nome}</strong>? O acesso será encerrado e a conta sairá das listagens. Esta ação não pode ser desfeita no painel.</p>
          <div className={styles.acoes}><Button inline variant="link" disabled={acao.enviando} onClick={() => setConfirmando(false)}>Cancelar</Button><Button inline variant="perigo" size="sm" disabled={acao.enviando} onClick={() => void excluir()}>Confirmar exclusão</Button></div>
        </div>}
      </div>
    </Dialogo>;
}

/* As ações sobre a conta, em pílulas com ícone, como as da cabeça dos detalhes do painel. */
function AcoesConta({ gestao, usuario }: Props & { usuario: Perfil }) {
  const { acao, mudarStatus, consulta, recuperarSenha, setConfirmando } = gestao;
  return <div className={styles.acoes}>
          {usuario.status !== 'ATIVO' && <Pilula icone="how_to_reg" disabled={acao.enviando} onClick={() => void mudarStatus('ATIVO')}>{usuario.desabilitadoEm ? 'Reativar conta' : 'Aprovar e ativar'}</Pilula>}
          {usuario.status === 'ATIVO' && <Pilula icone="work_off" disabled={acao.enviando} onClick={() => void mudarStatus('INATIVO')}>Desativar acesso</Pilula>}
          {usuario.status !== 'BLOQUEADO' && <Pilula icone="block" disabled={acao.enviando} onClick={() => void mudarStatus('BLOQUEADO')}>Bloquear acesso</Pilula>}
          <Pilula icone="mail" disabled={acao.enviando || !consulta.dados?.credenciaisConfiguradas} onClick={() => void recuperarSenha()}>Enviar recuperação de senha</Pilula>
          <Pilula icone="delete" tom="perigo" disabled={acao.enviando} onClick={() => setConfirmando(true)}>Excluir conta</Pilula>
        </div>;
}
