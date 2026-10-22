import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ICONES_DE_POSICAO, POSICAO_TAMANHO_MAXIMO, POSICOES_PRONTAS, type IconeDePosicao, type Posicao } from '../../posicoes';
import styles from './CampoDaPosicao.module.css';

const OUTRA = 'Outra';

/** O que o leitor de tela diz de cada ícone, já que na escolha ele aparece sozinho. */
const NOME_DO_ICONE: Record<IconeDePosicao, string> = {
  airline_seat_flat: 'Deitado',
  airline_seat_flat_angled: 'Reclinado',
  airline_seat_recline_normal: 'Sentado',
  self_improvement: 'Sentado no chão',
  accessibility_new: 'Em pé',
  directions_walk: 'Andando',
  sports_gymnastics: 'Apoiado',
};

type Props = { posicao: Posicao | null; aoMudar: (posicao: Posicao) => void; erro?: string };

/**
 * A posição do exercício: deitado, sentado, em pé ou "Outra", que abre o nome e
 * o ícone para a clínica escrever a dela. Opcional: sem nada marcado, o exercício
 * fica sem posição.
 */
export function CampoDaPosicao({ posicao, aoMudar, erro }: Props) {
  const pronta = posicao && POSICOES_PRONTAS.find((p) => p.nome === posicao.nome && p.icone === posicao.icone);
  const valor = !posicao ? '' : pronta ? pronta.nome : OUTRA;

  return (
    <div className={styles.posicao}>
      <Segmentado
        legenda="Posição"
        valor={valor}
        opcoes={[
          ...POSICOES_PRONTAS.map((p) => ({ value: p.nome, label: <><Simbolo nome={p.icone} />{p.nome}</> })),
          { value: OUTRA, label: <><Simbolo nome="edit" />{OUTRA}</> },
        ]}
        onMudar={(v) => aoMudar(POSICOES_PRONTAS.find((p) => p.nome === v) ?? { nome: '', icone: 'self_improvement' })}
      />
      {valor === OUTRA && posicao && (
        <>
          <TextField
            label="Nome da posição"
            maxLength={POSICAO_TAMANHO_MAXIMO}
            value={posicao.nome}
            onChange={(ev) => aoMudar({ ...posicao, nome: ev.target.value })}
          />
          <Segmentado
            legenda="Ícone da posição"
            valor={posicao.icone}
            opcoes={ICONES_DE_POSICAO.map((i) => ({ value: i, label: <><Simbolo nome={i} tamanho={1.25} /><span className="sr-only">{NOME_DO_ICONE[i]}</span></> }))}
            onMudar={(icone) => aoMudar({ ...posicao, icone })}
          />
        </>
      )}
      {erro && <p className={styles.erro}>{erro}</p>}
    </div>
  );
}
