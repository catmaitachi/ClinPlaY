import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { useAcao } from '../../../../hooks/useAcao';
import { enviarFeedback, mensagemDeErro } from '../../api';
import { guardarFeitoRecente } from '../../feitoRecente';
import styles from './FeedbackPage.module.css';

const NIVEIS = ['0', '1', '2', '3', '4', '5'] as const;
type Nivel = (typeof NIVEIS)[number];

type EstadoDeChegada = { exercicio?: string; streakAntes?: number; prescricaoId?: string };

/**
 * O feedback depois da execução (spec/modulos/acompanhamentos.md, "Execução e
 * feedback"): a dificuldade de 0 a 5 é obrigatória e a observação, opcional.
 * Sair sem responder não desfaz a execução, que já contou; o feedback fica
 * pendente e é pedido antes da próxima (ACO-A08).
 */
export function FeedbackPage() {
  const { execucaoId = '' } = useParams();
  const navigate = useNavigate();
  const chegada = (useLocation().state ?? {}) as EstadoDeChegada;
  const [nivel, setNivel] = useState<Nivel | ''>('');
  const [observacao, setObservacao] = useState('');
  const [faltaNivel, setFaltaNivel] = useState(false);
  const acao = useAcao(mensagemDeErro);

  const voltar = () => {
    if (chegada.exercicio && chegada.prescricaoId) {
      guardarFeitoRecente({ prescricaoId: chegada.prescricaoId, exercicio: chegada.exercicio, streakAntes: chegada.streakAntes ?? null });
    }
    navigate('/dashboard', { replace: true });
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (nivel === '') {
      setFaltaNivel(true);
      return;
    }
    const r = await acao.executar(() => enviarFeedback(execucaoId, Number(nivel), observacao), 'Enviado.');
    if (r.ok) voltar();
  }

  return (
    <main className={styles.pagina}>
      <form className={styles.cartao} onSubmit={(e) => void enviar(e)} noValidate>
        <header className={styles.cabeca}>
          <h1 className={styles.titulo}>Como foi?</h1>
          {chegada.exercicio && <p className={styles.subtitulo}>{chegada.exercicio}. A clínica vê o que você contar aqui.</p>}
        </header>

        <div className={styles.nivel}>
          <Segmentado
            legenda="Dificuldade"
            valor={nivel as Nivel}
            opcoes={NIVEIS.map((n) => ({ value: n, label: n }))}
            onMudar={(v) => {
              setNivel(v);
              setFaltaNivel(false);
            }}
          />
          <p className={styles.extremos} aria-hidden="true">
            <span>Muito fácil</span>
            <span>Muito difícil</span>
          </p>
          {faltaNivel && (
            <p className={styles.erroCampo} role="alert">
              Escolha a dificuldade, de 0 a 5.
            </p>
          )}
        </div>

        <TextAreaField
          label="Observação (opcional)"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Algo que a clínica deva saber"
        />

        {acao.erro && (
          <Callout tom="erro" role="alert">
            {acao.erro}
          </Callout>
        )}

        <div className={styles.acoes}>
          <Button type="submit" variant="primary" inline disabled={acao.enviando}>
            {acao.enviando ? 'Enviando…' : 'Enviar'}
          </Button>
          <Button type="button" variant="link" inline onClick={voltar} disabled={acao.enviando}>
            Agora não
          </Button>
        </div>
      </form>
    </main>
  );
}
