import { useState, type FormEvent } from 'react';
import { ScrollRestoration, useLocation, useNavigate, useParams } from 'react-router-dom';
import { chaveDaRolagem } from '../../../../lib/rolagem';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { useAcao } from '../../../../hooks/useAcao';
import { enviarFeedback, mensagemDeErro } from '../../api';
import { guardarFeitoRecente } from '../../feitoRecente';
import styles from './FeedbackPage.module.css';

const NIVEIS = [0, 1, 2, 3, 4, 5] as const;

type EstadoDeChegada = { exercicio?: string; streakAntes?: number; prescricaoId?: string; profissional?: string };

/**
 * O feedback depois da execução (spec/modulos/acompanhamentos.md, "Execução e
 * feedback"): a dificuldade de 0 a 5 é obrigatória e a observação, opcional.
 * Sair sem responder não desfaz a execução, que já contou; o feedback fica
 * pendente e é pedido antes da próxima (ACO-A08).
 *
 * A escala é uma fileira de seis botões redondos e grandes, e o escolhido vira
 * carimbo, como as casas da cartela. Antes dela, o porquê de responder: é com a
 * dificuldade que o profissional adapta o exercício (pedido do Lucas, 22/10/2026).
 */
export function FeedbackPage() {
  const { execucaoId = '' } = useParams();
  const navigate = useNavigate();
  const chegada = (useLocation().state ?? {}) as EstadoDeChegada;
  const [nivel, setNivel] = useState<number | null>(null);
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
    if (nivel === null) {
      setFaltaNivel(true);
      return;
    }
    const r = await acao.executar(() => enviarFeedback(execucaoId, nivel, observacao), 'Enviado.');
    if (r.ok) voltar();
  }

  return (
    <main className={styles.pagina}>
      <ScrollRestoration getKey={chaveDaRolagem} />
      <div className={styles.coluna}>
        <FaixaVerde noTopoDaTela>
          <h1 className={styles.titulo}>Como foi?</h1>
          {chegada.exercicio && <p className={styles.exercicio}>{chegada.exercicio}</p>}
        </FaixaVerde>

        <form className={styles.cartao} onSubmit={(e) => void enviar(e)} noValidate>
          <p className={styles.porque}>
            <span className={styles.porqueIcone}>
              <Simbolo nome="lightbulb" tamanho={1.5} />
            </span>
            Saber a dificuldade ajuda {chegada.profissional ?? 'o profissional'} a adaptar o exercício para você.
          </p>

          <fieldset className={styles.nivel} aria-describedby={faltaNivel ? 'falta-nivel' : undefined}>
            <legend className={styles.legenda}>Quão difícil foi, de 0 a 5?</legend>
            <div className={styles.escala}>
              {NIVEIS.map((n) => (
                <label key={n} className={styles.opcao}>
                  <input
                    type="radio"
                    name="dificuldade"
                    value={n}
                    checked={nivel === n}
                    onChange={() => {
                      setNivel(n);
                      setFaltaNivel(false);
                    }}
                    className="sr-only"
                  />
                  <span className={styles.numero} aria-hidden="true">
                    {n}
                  </span>
                  <span className="sr-only">{n === 0 ? '0, muito fácil' : n === 5 ? '5, muito difícil' : n}</span>
                </label>
              ))}
            </div>
            <p className={styles.extremos} aria-hidden="true">
              <span>Muito fácil</span>
              <span>Muito difícil</span>
            </p>
            {faltaNivel && (
              <p id="falta-nivel" className={styles.erroCampo} role="alert">
                Escolha a dificuldade, de 0 a 5.
              </p>
            )}
          </fieldset>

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
            <Button type="submit" variant="primary" size="lg" disabled={acao.enviando}>
              {acao.enviando ? 'Enviando…' : 'Enviar'}
            </Button>
            <Button type="button" variant="link" inline onClick={voltar} disabled={acao.enviando}>
              Agora não
            </Button>
          </div>
        </form>
      </div>
    </main>
  );
}
