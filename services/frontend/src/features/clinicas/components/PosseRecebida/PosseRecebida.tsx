import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { CAMINHO_POSSES_RECEBIDAS, mensagemDeErro, responderPosse } from '../../api';
import { useClinicaAberta } from '../../contexto';
import type { PosseRecebida as Posse } from '../../types';
import styles from './PosseRecebida.module.css';

/**
 * O pedido para assumir a clínica aberta (RF35; CLI-A12), no alto do painel de quem o
 * recebeu. Aceitar é o que muda a posse; recusar deixa tudo como estava. Sem pedido para
 * esta clínica, não desenha nada.
 */
export function PosseRecebida() {
  const aberta = useClinicaAberta();
  const consulta = useConsulta<Posse[]>(CAMINHO_POSSES_RECEBIDAS, mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const posse = consulta.dados?.find((p) => p.clinicaId === aberta.clinicaId);
  if (!posse) return null;

  async function responder(aceitar: boolean) {
    if (!posse) return;
    const r = await acao.executar(() => responderPosse(posse.id, aceitar), '');
    if (r.ok) {
      consulta.recarregar();
      aberta.recarregar();
    }
  }

  return (
    <section className={styles.pedido} aria-labelledby="posse-recebida-titulo">
      <Simbolo nome="workspace_premium" tamanho={1.6} className={styles.icone} />
      <div className={styles.texto}>
        <h2 id="posse-recebida-titulo" className={styles.titulo}>
          {posse.de} quer passar a posse de {posse.clinica} para você
        </h2>
        <p className={styles.detalhe}>
          Aceitando, você vira o responsável: com todas as permissões, e só você passa a posse adiante. {posse.de.split(' ')[0]} continua na equipe,
          sem permissões.
        </p>
        {acao.erro && (
          <Callout tom="erro" role="alert">
            {acao.erro}
          </Callout>
        )}
      </div>
      <div className={styles.acoes}>
        <Button type="button" variant="link" inline onClick={() => void responder(false)} disabled={acao.enviando}>
          Recusar
        </Button>
        <Button type="button" size="sm" inline onClick={() => void responder(true)} disabled={acao.enviando}>
          {acao.enviando ? 'Enviando…' : 'Aceitar a posse'}
        </Button>
      </div>
    </section>
  );
}
