import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './TelaDoPainel.module.css';

/**
 * A tela do notebook do hero: o painel do profissional DE VERDADE, na aba
 * Acompanhamentos, como ele aparece numa janela de 1440 por 900 (20/10/2026).
 *
 * ---- Desenhada no tamanho real e encolhida inteira ----
 *
 * O mock anterior era um painel inventado, desenhado no tamanho do notebook, e
 * por isso não se parecia com o produto. Este é montado com as medidas do
 * painel (`PainelProfissional`, `MenuDaClinica`, `LinhaDePaciente`,
 * `TrilhoAoVivo`, `BarraDaAba`): os mesmos tokens, em `rem`, numa tela de
 * 1440px; depois a tela inteira encolhe por `transform: scale` até a largura da
 * tela do notebook. É um print vivo: nítido em qualquer densidade, sem peso de
 * imagem, e com as proporções do sistema porque é o sistema desenhado.
 *
 * A escala vem de um `ResizeObserver` que escreve `--escala` direto no nó, sem
 * renderizar de novo: CSS não divide comprimento por comprimento. A primeira
 * medida é tirada antes da pintura (`useLayoutEffect`), e a tela não pisca.
 *
 * Mudou o painel, mude aqui. Os dados são os da demonstração (`lib/demo`),
 * copiados à mão para o pacote da landing não carregar o mundo inteiro dela.
 *
 * É decoração (`aria-hidden` na moldura): o texto do hero já diz o mesmo.
 */

const LARGURA = 1440;

/** A foto da demonstração: a mesma silhueta de `lib/demo/mundo.ts`. */
function Retrato({ fundo, pele }: { fundo: string; pele: string }) {
  return (
    <svg viewBox="0 0 64 64" className={styles.retrato}>
      <rect width="64" height="64" fill={fundo} />
      <circle cx="32" cy="25" r="11" fill={pele} />
      <path d="M11 64c2-13 10-20 21-20s19 7 21 20z" fill={pele} />
    </svg>
  );
}

const MENU: { icone: NomeSimbolo; rotulo: string; contagem?: number }[] = [
  { icone: 'clinical_notes', rotulo: 'Acompanhamentos', contagem: 5 },
  { icone: 'calendar_month', rotulo: 'Agenda', contagem: 1 },
  { icone: 'groups', rotulo: 'Pacientes' },
  { icone: 'badge', rotulo: 'Profissionais' },
  { icone: 'physical_therapy', rotulo: 'Exercícios' },
  { icone: 'payments', rotulo: 'Pagamentos' },
  { icone: 'history', rotulo: 'Histórico' },
  { icone: 'domain', rotulo: 'Clínica' },
];

type Linha = {
  nome: string;
  titulo: string;
  retrato?: { fundo: string; pele: string };
  progresso?: number;
  esperado?: number;
  feedbacks?: number;
  etiqueta?: { texto: string; tom?: 'aviso' };
};

const ATENCAO: Linha[] = [
  { nome: 'Eduardo Farias', titulo: 'Dor cervical e postura', retrato: { fundo: '#dbe4f3', pele: '#8a5a3c' }, progresso: 67, esperado: 75, feedbacks: 4 },
  { nome: 'Jorge Almeida', titulo: 'Pós-operatório do ombro esquerdo', progresso: 47, esperado: 100, feedbacks: 3 },
  { nome: 'Marina Duarte', titulo: 'Reabilitação do joelho direito', retrato: { fundo: '#cfe8df', pele: '#b07a5c' }, progresso: 86, esperado: 90, feedbacks: 3 },
  { nome: 'Carla Mendes', titulo: 'Lombalgia aguda', retrato: { fundo: '#ece0f0', pele: '#c99372' }, progresso: 17, esperado: 60, etiqueta: { texto: 'Atrás do previsto', tom: 'aviso' } },
  { nome: 'Gabriela Nunes', titulo: 'Artrose de quadril', retrato: { fundo: '#f3e6cf', pele: '#d0a07e' }, progresso: 81, esperado: 100, etiqueta: { texto: 'Atrás do previsto', tom: 'aviso' } },
];

const ANDAMENTO: Linha[] = [
  { nome: 'Sônia Ribeiro', titulo: 'Lombalgia crônica', etiqueta: { texto: 'Aguardando aceite' } },
  { nome: 'Caio Tanaka', titulo: 'Entorse de tornozelo', retrato: { fundo: '#e4ecd8', pele: '#d8a882' }, progresso: 54, esperado: 55, etiqueta: { texto: 'Em dia' } },
];

const iniciais = (nome: string) =>
  nome
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

function LinhaDoAcompanhamento({ linha, i }: { linha: Linha; i: number }) {
  return (
    <li className={styles.linha} style={{ '--i': i } as CSSProperties}>
      <span className={styles.avatar}>{linha.retrato ? <Retrato {...linha.retrato} /> : iniciais(linha.nome)}</span>
      <span className={styles.quem}>
        <span className={styles.nome}>{linha.nome}</span>
        <span className={styles.titulo}>{linha.titulo}</span>
      </span>
      {linha.progresso === undefined ? (
        <span className={styles.semDado}>Sem dado</span>
      ) : (
        <span className={styles.barra}>
          <span className={styles.trilhoBarra}>
            <span className={styles.preenchido} style={{ width: `${linha.progresso}%` }} />
            <span className={styles.esperado} style={{ left: `${linha.esperado}%` }} />
          </span>
          <span className={styles.numero}>{linha.progresso}%</span>
        </span>
      )}
      <span className={styles.estado}>
        {linha.etiqueta && (
          <span className={styles.chip} data-tom={linha.etiqueta.tom}>
            {linha.etiqueta.texto}
          </span>
        )}
      </span>
      <span className={styles.acao}>
        {linha.feedbacks && (
          <span className={styles.botao}>
            <Simbolo nome="chat" tamanho={1.05} />
            Ver {linha.feedbacks} feedbacks
          </span>
        )}
      </span>
    </li>
  );
}

function Pontos({ n }: { n: number }) {
  return (
    <span className={styles.pontos}>
      {[1, 2, 3, 4, 5].map((p) => (
        <span key={p} data-cheio={p <= n || undefined} />
      ))}
    </span>
  );
}

const ONTEM = [
  { nome: 'Marina Duarte', detalhe: '3 exercícios', nota: 2 },
  { nome: 'Eduardo Farias', detalhe: 'Prancha apoiada', nota: 2 },
  { nome: 'Gabriela Nunes', detalhe: '2 exercícios', nota: 2 },
  { nome: 'Carla Mendes', detalhe: 'Ponte de glúteo', nota: 2 },
];

function TituloDoTrilho({ icone, rotulo, numero }: { icone?: NomeSimbolo; rotulo: string; numero?: number }) {
  return (
    <span className={styles.tituloTrilho}>
      {icone ? <Simbolo nome={icone} tamanho={1.1} className={styles.iconeTrilho} /> : <span className={styles.pulso} />}
      <span className={styles.rotuloTrilho}>{rotulo}</span>
      {numero !== undefined && <span className={styles.numeroTrilho}>{numero}</span>}
      <Simbolo nome="expand_more" tamanho={1.15} className={styles.setaTrilho} />
    </span>
  );
}

export function TelaDoPainel() {
  const janela = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = janela.current;
    if (!el) return;
    const medir = () => el.style.setProperty('--escala', String(el.clientWidth / LARGURA));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={janela} className={styles.janela}>
      <div className={styles.painel}>
        <div className={styles.cabeca}>
          <LogoHorizontal height={32} />
          <span className={styles.cabecaAcoes}>
            <span className={styles.botaoIcone}>
              <Simbolo nome="right_panel_close" tamanho={1.3} />
            </span>
            <span className={styles.seletor}>
              Clínica Movimento
              <Simbolo nome="unfold_more" tamanho={1.15} className={styles.setaSeletor} />
              <span className={styles.pontoSeletor} />
            </span>
            <span className={styles.eu}>RM</span>
          </span>
        </div>

        <div className={styles.menu}>
          <ul className={styles.itens}>
            {MENU.map((item, i) => (
              <li key={item.rotulo} className={styles.item} data-ativo={i === 0 || undefined}>
                <Simbolo nome={item.icone} cheio={i === 0} tamanho={1.3} className={styles.iconeMenu} />
                <span className={styles.rotuloMenu}>{item.rotulo}</span>
                {item.contagem && <span className={styles.contagem}>{item.contagem}</span>}
              </li>
            ))}
          </ul>
          <div className={styles.pe}>
            <span className={styles.seguro}>
              <Simbolo nome="visibility_off" tamanho={1.15} />
              <span className={styles.rotuloMenu}>Modo seguro</span>
              <span className={styles.interruptor} />
            </span>
            <span className={styles.recolher}>
              <Simbolo nome="left_panel_close" tamanho={1.3} />
              <span className={styles.rotuloRecolher}>Recolher menu</span>
            </span>
          </div>
        </div>

        <div className={styles.conteudo}>
          <div className={styles.barraDaAba}>
            <div className={styles.linhaDaAba}>
              <span className={styles.tituloAba}>Acompanhamentos</span>
              <span className={styles.busca}>
                <Simbolo nome="search" tamanho={1.2} />
                Paciente ou acompanhamento
              </span>
              <span className={styles.botaoDaAba}>
                <Simbolo nome="tune" tamanho={1.15} />
                Filtros
                <Simbolo nome="expand_more" tamanho={1.1} className={styles.setaSeletor} />
              </span>
            </div>
            <div className={styles.acoesDaAba}>
              <span className={styles.botaoDaAba}>
                <Simbolo nome="add" tamanho={1.15} className={styles.iconeVerde} />
                Novo
              </span>
              <span className={styles.segmentado}>
                <span data-escolhida>Meus</span>
                <span>Da equipe</span>
              </span>
            </div>
          </div>

          <p className={styles.bloco}>Pedem sua atenção</p>
          <ul className={styles.lista}>
            {ATENCAO.map((l, i) => (
              <LinhaDoAcompanhamento key={l.nome} linha={l} i={i} />
            ))}
          </ul>

          <p className={styles.bloco}>Em andamento</p>
          <ul className={styles.lista}>
            {ANDAMENTO.map((l, i) => (
              <LinhaDoAcompanhamento key={l.nome} linha={l} i={ATENCAO.length + i} />
            ))}
          </ul>
        </div>

        <div className={styles.trilho}>
          <div className={styles.secao}>
            <TituloDoTrilho icone="person_add" rotulo="Pedidos para entrar" numero={2} />
            <ul className={styles.listaTrilho}>
              {[
                ['Renata Costa', 'Paciente'],
                ['Diego Araújo', 'Profissional'],
              ].map(([nome, papel]) => (
                <li key={nome} className={styles.linhaTrilho}>
                  <span className={styles.quem}>
                    <span className={styles.nomeTrilho}>{nome}</span>
                    <span className={styles.detalhe}>{papel}</span>
                  </span>
                  <span className={styles.respostas}>
                    <span className={styles.aprovar}>
                      <Simbolo nome="check" tamanho={1.2} />
                    </span>
                    <span className={styles.recusar}>
                      <Simbolo nome="close" tamanho={1.2} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.secao}>
            <TituloDoTrilho icone="calendar_month" rotulo="Consultas de hoje" numero={1} />
            <ul className={styles.listaTrilho}>
              <li className={styles.linhaTrilho}>
                <span className={styles.quem}>
                  <span className={styles.nomeTrilho}>Gabriela Nunes</span>
                  <span className={styles.detalhe}>Artrose de quadril</span>
                </span>
                <span className={styles.hora}>10:30</span>
              </li>
            </ul>
          </div>

          <div className={styles.secao}>
            <TituloDoTrilho rotulo="Feito em casa" />
            <div className={styles.dias}>
              {/* O que acabou de chegar: entra depois da tela montada, acende e
                  esfria, como no trilho de verdade. É a promessa do hero
                  acontecendo dentro dele. */}
              <div className={styles.chegada}>
                <div className={styles.chegadaDentro}>
                  <p className={styles.dia}>Hoje</p>
                  <div className={`${styles.linhaTrilho} ${styles.novo}`}>
                    <span className={styles.quem}>
                      <span className={styles.nomeTrilho}>Jorge Almeida</span>
                      <span className={styles.detalhe}>Rotação externa com elástico</span>
                    </span>
                    <Pontos n={3} />
                  </div>
                </div>
              </div>
              <div>
                <p className={styles.dia}>Ontem</p>
                <ul className={styles.listaTrilho}>
                  {ONTEM.map((e) => (
                    <li key={e.nome} className={styles.linhaTrilho}>
                      <span className={styles.quem}>
                        <span className={styles.nomeTrilho}>{e.nome}</span>
                        <span className={styles.detalhe}>{e.detalhe}</span>
                      </span>
                      <Pontos n={e.nota} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
