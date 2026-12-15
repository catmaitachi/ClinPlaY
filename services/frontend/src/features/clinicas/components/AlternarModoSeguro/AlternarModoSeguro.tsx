import { Interruptor } from '../../../../components/ui/Interruptor/Interruptor';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { relerConsultas } from '../../../../hooks/useConsulta';
import { useAuth } from '../../../auth/useAuth';
import { definirModoSeguro, mensagemDeErro } from '../../api';
import styles from './AlternarModoSeguro.module.css';

type Props = {
  /** Depois de o servidor confirmar: a tela relê os dados, já filtrados por ele. */
  aoMudar: () => void;
};

/**
 * O modo seguro do profissional (spec/modulos/identidade.md, IDE-18): para
 * quando a tela pode ser vista por outra pessoa. Quem esconde os dados é o
 * servidor; o interruptor só pede, relê o perfil (de onde vem o estado dele) e
 * pede à tela que releia os dados: o painel por `aoMudar` e as páginas de detalhe,
 * que têm consulta própria, por `relerConsultas`.
 */
export function AlternarModoSeguro({ aoMudar }: Props) {
  const { usuario, recarregarPerfil } = useAuth();
  const ligado = Boolean(usuario?.modoSeguro);
  const acao = useAcao(mensagemDeErro);

  async function alternar() {
    const r = await acao.executar(() => definirModoSeguro(!ligado), '');
    if (r.ok) {
      await recarregarPerfil();
      aoMudar();
      relerConsultas();
    }
  }

  return (
    <div className={styles.envoltorio}>
      <Interruptor ligado={ligado} aoAlternar={() => void alternar()} disabled={acao.enviando} className={styles.pilula}>
        <Simbolo nome="visibility_off" tamanho={1.15} />
        <span className={styles.rotulo}>Modo seguro</span>
      </Interruptor>
      {acao.erro && (
        <p className={styles.erro} role="alert">
          {acao.erro}
        </p>
      )}
    </div>
  );
}
