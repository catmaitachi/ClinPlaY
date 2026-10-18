import { Callout } from '../../../../components/ui/Callout/Callout';
import { CheckCircleIcon, EyeIcon, MoonIcon, SunIcon } from '../../../../components/ui/icons';
import type { Preferencias, TamanhoFonte, Tema } from '../../../auth/types';
import type { EdicaoPreferencias } from '../../hooks/usePreferencias';
import { TEMA_ESCURO_LIGADO } from '../../../../lib/tema';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import styles from './PreferenciasSecao.module.css';

type PreferenciasSecaoProps = {
  preferencias: EdicaoPreferencias;
};

const TAMANHOS: { valor: TamanhoFonte; rotulo: string }[] = [
  { valor: 'PADRAO', rotulo: 'Padrão' },
  { valor: 'GRANDE', rotulo: 'Grande' },
  { valor: 'MAIOR', rotulo: 'Maior' },
];

/**
 * O tema é TRI-ESTADO, e é o que o separa dos três ajustes abaixo.
 *
 * Aqueles só ligam: a media query do sistema é um piso que o produto não rebaixa, porque
 * quem a configurou tem uma necessidade estabelecida. `prefers-color-scheme` não é isso,
 * é gosto — ter o aparelho no escuro e este produto no claro é escolha legítima. Daí
 * "Automático" existir, e ser o padrão.
 */
const TEMAS: { valor: Tema; rotulo: string; apoio: string }[] = [
  { valor: 'SISTEMA', rotulo: 'Automático', apoio: 'Segue o aparelho.' },
  { valor: 'CLARO', rotulo: 'Claro', apoio: 'Sempre claro.' },
  { valor: 'ESCURO', rotulo: 'Escuro', apoio: 'Sempre escuro.' },
];

/** As três que somam com o que o sistema operacional já pede. */
const AJUSTES: { campo: keyof Preferencias; rotulo: string; apoio: string }[] = [
  {
    campo: 'reduzirMovimento',
    rotulo: 'Reduzir movimento',
    apoio: 'Desliga animações e transições.',
  },
  {
    campo: 'altoContraste',
    rotulo: 'Alto contraste',
    apoio: 'Superfícies opacas e contorno definido entre os blocos.',
  },
  {
    campo: 'reduzirTransparencia',
    rotulo: 'Reduzir transparência',
    apoio: 'Troca o vidro desfocado por superfície sólida.',
  },
];

/**
 * Preferências de apresentação da conta.
 *
 * **Não tem botão de salvar**, e isso é o contrário de descuido: preferência de
 * acessibilidade se confere olhando o resultado, e quem aumenta a fonte precisa ver a
 * página crescer para saber se era esse o tamanho que queria. Um "Salvar" no fim
 * obrigaria a escolher às cegas e só depois descobrir.
 *
 * **As três opções de ajuste LIGAM, nunca desligam.** Desmarcar "reduzir movimento" não
 * devolve as animações a quem pediu menos movimento no sistema operacional: o CSS soma as
 * duas condições em vez de trocar uma pela outra. É o motivo de o texto dizer o que a
 * opção FAZ e não prometer controle sobre o que o sistema já decidiu.
 *
 * **A escala de fonte é feita em fichas, não num `<select>`**, pelo mesmo argumento do
 * seletor de perfil no cadastro: com três opções, esconder as alternativas atrás de um
 * menu custa um clique e não economiza espaço. Por baixo são `<input type="radio">` de
 * verdade, escondidos com `.sr-only`, o que preserva as setas do teclado e o agrupamento
 * do `fieldset`. Os ajustes usam a mesma peça em `checkbox`: a linguagem visual da seção
 * é uma só, e a diferença entre escolher um entre três e ligar cada um é a que o próprio
 * controle nativo já expressa.
 */
export function PreferenciasSecao({ preferencias }: PreferenciasSecaoProps) {
  const { valores, erro, salvando, trocar } = preferencias;

  return (
    <SecaoPerfil titulo="Preferências" icone={<EyeIcon size={18} />}>
      <div className={styles.blocos}>
        <fieldset className={styles.grupo}>
          <legend className={styles.rotulo}>Tamanho da fonte</legend>

          <div className={styles.fichas}>
            {TAMANHOS.map(({ valor, rotulo }) => {
              const ativa = valores.tamanhoFonte === valor;

              return (
                <label
                  key={valor}
                  className={[styles.ficha, ativa && styles.fichaAtiva].filter(Boolean).join(' ')}
                >
                  <input
                    type="radio"
                    name="tamanho-fonte"
                    value={valor}
                    checked={ativa}
                    disabled={salvando === 'tamanhoFonte'}
                    onChange={() => void trocar('tamanhoFonte', valor)}
                    className="sr-only"
                  />
                  {/* O rótulo cresce junto com a opção que representa: a ficha
                      "Maior" é lida no tamanho que ela aplica, então a escolha é
                      conferida antes do clique e não depois. */}
                  <span className={`${styles.fichaRotulo} ${styles[`amostra_${valor}`]}`}>
                    {rotulo}
                  </span>
                  {ativa && (
                    <CheckCircleIcon size={17} className={styles.fichaCheck} aria-hidden="true" />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Tema escuro desligado por ora: sem ele, a escolha não teria efeito visível. */}
        {TEMA_ESCURO_LIGADO && (
          <fieldset className={styles.grupo}>
            <legend className={styles.rotulo}>Tema</legend>

            <div className={styles.fichas}>
              {TEMAS.map(({ valor, rotulo, apoio }) => {
                const ativa = valores.tema === valor;

                return (
                  <label
                    key={valor}
                    className={[styles.ficha, styles.fichaTema, ativa && styles.fichaAtiva]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <input
                      type="radio"
                      name="tema"
                      value={valor}
                      checked={ativa}
                      disabled={salvando === 'tema'}
                      onChange={() => void trocar('tema', valor)}
                      className="sr-only"
                    />
                    {/* A amostra é um disco meio claro e meio escuro, e ela existe
                        porque o rótulo sozinho não mostra o resultado: aqui, ao
                        contrário da escala de fonte, a ficha não pode ser lida NA
                        aparência que aplica sem repintar a página inteira. */}
                    <span
                      /* `SISTEMA` não tem classe própria: ele É o disco de base, com as
                         duas metades. Filtrar em vez de interpolar direto evita a classe
                         literal "undefined" no DOM. */
                      className={[styles.amostraTema, styles[`disco_${valor}`]]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    >
                      {valor === 'ESCURO' ? <MoonIcon size={15} /> : <SunIcon size={15} />}
                    </span>
                    <span className={styles.ajusteTexto}>
                      <span className={styles.fichaRotulo}>{rotulo}</span>
                      <span className={styles.fichaApoio}>{apoio}</span>
                    </span>
                    {ativa && (
                      <CheckCircleIcon size={17} className={styles.fichaCheck} aria-hidden="true" />
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <fieldset className={styles.grupo}>
          <legend className={styles.rotulo}>Ajustes de acessibilidade</legend>

          <div className={styles.fichas}>
            {AJUSTES.map(({ campo, rotulo, apoio }) => {
              const ativa = valores[campo] === true;

              return (
                <label
                  key={campo}
                  className={[
                    styles.ficha,
                    styles.fichaAjuste,
                    ativa && styles.fichaAtiva,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={ativa}
                    disabled={salvando === campo}
                    onChange={(evento) => void trocar(campo, evento.target.checked)}
                    className="sr-only"
                  />
                  <span className={styles.ajusteTexto}>
                    <span className={styles.fichaRotulo}>{rotulo}</span>
                    <span className={styles.fichaApoio}>{apoio}</span>
                  </span>
                  {ativa && (
                    <CheckCircleIcon size={17} className={styles.fichaCheck} aria-hidden="true" />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        {erro && (
          <Callout tom="erro" role="alert">
            {erro}
          </Callout>
        )}
      </div>
    </SecaoPerfil>
  );
}
