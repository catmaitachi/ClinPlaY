import { useId } from 'react';
import { Mais, Menos, Pausar, Recomecar, Tocar } from '../../../components/ui/icones';
import { Vidro } from '../../../components/ui/Vidro/Vidro';
import estilos from './PainelDaPrevia.module.css';
import { LIMITES, type Campo, type ConfiguracaoDaPrevia, type Fase } from './roteiro';
import type { Leitura } from './usePrevia';

const NOME_DA_FASE: Record<Fase, string> = {
  contagem: 'Prepare',
  ida: 'Ida',
  volta: 'Volta',
  descanso: 'Descanso',
  concluida: 'Concluída',
};

/* Os nomes são os do glossário da spec. */
const CAMPOS: { campo: Campo; nome: string; unidade: string }[] = [
  { campo: 'series', nome: 'Séries', unidade: '' },
  { campo: 'repeticoes', nome: 'Repetições', unidade: '' },
  { campo: 'ida', nome: 'Ida', unidade: 's' },
  { campo: 'volta', nome: 'Volta', unidade: 's' },
  { campo: 'descanso', nome: 'Descanso', unidade: 's' },
];

function relogio(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

type PainelDaPreviaProps = {
  className?: string;
  config: ConfiguracaoDaPrevia;
  leitura: Leitura;
  pausada: boolean;
  aoAlternarPausa: () => void;
  aoRecomecar: () => void;
  aoAjustar: (campo: Campo, direcao: 1 | -1) => void;
};

/** O painel da prévia: o que o minijogo está fazendo agora e os tempos que o visitante pode mudar. */
export function PainelDaPrevia({
  className,
  config,
  leitura,
  pausada,
  aoAlternarPausa,
  aoRecomecar,
  aoAjustar,
}: PainelDaPreviaProps) {
  const concluida = leitura.fase === 'concluida';

  /* O aviso só muda de texto na troca de série, no descanso e no fim. Ida e
     volta não são anunciadas uma a uma: seria um aviso a cada poucos segundos. */
  const aviso =
    leitura.fase === 'contagem'
      ? 'Prévia começando.'
      : leitura.fase === 'descanso'
        ? `Descanso de ${config.descanso} segundos.`
        : concluida
          ? 'Prévia concluída.'
          : `Série ${leitura.serie} de ${config.series}.`;

  return (
    <Vidro como="section" raio={28} className={className} aria-label="Prévia do minijogo Bolha">
      <div className={estilos.painel}>
        <div className={estilos.topo}>
          <div className={estilos.agora}>
            <p className={estilos.fase}>{pausada ? 'Pausada' : NOME_DA_FASE[leitura.fase]}</p>
            <dl className={estilos.leituras}>
              <div>
                <dt>Série</dt>
                <dd>
                  {leitura.serie} de {config.series}
                </dd>
              </div>
              <div>
                <dt>Repetição</dt>
                <dd>
                  {leitura.repeticao} de {config.repeticoes}
                </dd>
              </div>
              <div>
                <dt>Faltam</dt>
                <dd role="timer">{relogio(leitura.segundosTotais)}</dd>
              </div>
            </dl>
          </div>

          <div className={estilos.acoes}>
            {concluida ? (
              <button type="button" className={estilos.acao} onClick={aoRecomecar}>
                <Tocar tamanho={16} />
                Ver de novo
              </button>
            ) : (
              <>
                <button type="button" className={estilos.acao} onClick={aoAlternarPausa}>
                  {pausada ? <Tocar tamanho={16} /> : <Pausar tamanho={20} />}
                  {pausada ? 'Continuar' : 'Pausar'}
                </button>
                <button type="button" className={estilos.acao} onClick={aoRecomecar}>
                  <Recomecar tamanho={20} />
                  Recomeçar
                </button>
              </>
            )}
          </div>
        </div>

        <div className={estilos.tempos}>
          <div className={estilos.ajustes} role="group" aria-label="Tempos da prévia">
            {CAMPOS.map(({ campo, nome, unidade }) => (
              <Ajuste
                key={campo}
                nome={nome}
                unidade={unidade}
                valor={config[campo]}
                minimo={LIMITES[campo].min}
                maximo={LIMITES[campo].max}
                aoMudar={(direcao) => aoAjustar(campo, direcao)}
              />
            ))}
          </div>

          <p className={estilos.nota}>
            <span className={estilos.exemplo}>Exemplo</span>
            Prévia do minijogo Bolha. Mude os tempos e ela obedece.
          </p>
        </div>
      </div>

      <p className="cp-so-leitor" role="status">
        {aviso}
      </p>
    </Vidro>
  );
}

type AjusteProps = {
  nome: string;
  unidade: string;
  valor: number;
  minimo: number;
  maximo: number;
  aoMudar: (direcao: 1 | -1) => void;
};

function Ajuste({ nome, unidade, valor, minimo, maximo, aoMudar }: AjusteProps) {
  const id = useId();

  return (
    <div className={estilos.ajuste}>
      <span id={id} className={estilos.rotulo}>
        {nome}
      </span>
      <div className={estilos.passos}>
        <button
          type="button"
          className={estilos.passo}
          aria-label={`Diminuir ${nome.toLowerCase()}`}
          disabled={valor <= minimo}
          onClick={() => aoMudar(-1)}
        >
          <Menos tamanho={20} />
        </button>
        <output className={estilos.valor} aria-labelledby={id}>
          {valor}
          {unidade && <span className={estilos.unidade}>{unidade}</span>}
        </output>
        <button
          type="button"
          className={estilos.passo}
          aria-label={`Aumentar ${nome.toLowerCase()}`}
          disabled={valor >= maximo}
          onClick={() => aoMudar(1)}
        >
          <Mais tamanho={20} />
        </button>
      </div>
    </div>
  );
}
