import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import type { NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { CheckCircleIcon, PlayMark } from '../../../../components/ui/icons';
import type { TipoMock } from '../../content';
import styles from './Mockups.module.css';

/**
 * Mocks das telas do produto.
 *
 * Servem de conteúdo das seções enquanto os GIFs das funcionalidades não
 * existem. São HTML e CSS — não imagem — o que significa peso zero de download,
 * nitidez em qualquer densidade de tela e cor vinda dos mesmos tokens do app.
 *
 * Todos são `aria-hidden` na moldura que os envolve: são ilustração do que o
 * texto ao lado já diz, e repeti-los no leitor de tela só faria barulho.
 * Quando um GIF real entrar em `content.ts`, o mock some sozinho.
 *
 * O mini-jogo e a sequência não têm mock: o paciente joga o `JogoIsometria` de
 * verdade, e os mocks que só o ilustravam saíram com ele (17/10/2026).
 */

function MockTratamento() {
  return (
    <div className={styles.tela}>
      <div className={styles.linhaTopo}>
        <div>
          <p className={styles.rotulo}>Tratamento</p>
          <p className={styles.titulo}>Ombro direito, pós-cirúrgico</p>
        </div>
        <span className={styles.chip}>Semana 3</span>
      </div>

      <div className={styles.progresso}>
        <div className={styles.progressoBarra}>
          <span className={styles.progressoPreenchido} />
        </div>
        <span className={styles.progressoValor}>68%</span>
      </div>

      {/* O retorno que o profissional recebe é o assunto da vitrine, então vem
          antes da lista: a tela é baixa, e o que fica embaixo é o que o
          aparelho corta. */}
      <div className={styles.retorno}>
        <p className={styles.rotulo}>Última execução</p>
        <p className={styles.retornoNota}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Simbolo key={n} nome="star" cheio={n <= 4} />
          ))}
        </p>
        <p className={styles.retornoTexto}>“Doeu menos que ontem.”</p>
      </div>

      <ul className={styles.lista}>
        {[
          ['Elevação frontal', '3 × 12'],
          ['Rotação externa', '3 × 15'],
          ['Isometria', '4 × 30s'],
        ].map(([nome, dose], i) => (
          <li key={nome} className={styles.item}>
            <CheckCircleIcon size={18} className={i < 2 ? styles.feito : styles.pendente} />
            <span className={styles.itemNome}>{nome}</span>
            <span className={styles.itemDose}>{dose}</span>
          </li>
        ))}
      </ul>

    </div>
  );
}

/* Gente de exemplo, sem número agregado: o progresso de UM paciente é campo de
   ilustração, "76% de adesão média" seria afirmação do produto (ver o
   comentário de `content.ts`). */
const PACIENTES = [
  { iniciais: 'AS', nome: 'Ana Souza', plano: 'Ombro direito · semana 3', progresso: 68 },
  { iniciais: 'BL', nome: 'Bruno Lima', plano: 'Joelho esquerdo · semana 6', progresso: 84 },
  { iniciais: 'CM', nome: 'Carla Mendes', plano: 'Lombar · semana 1', progresso: 14, parado: true },
  { iniciais: 'DR', nome: 'Diego Rocha', plano: 'Tornozelo · semana 4', progresso: 52 },
  { iniciais: 'EF', nome: 'Eduardo Farias', plano: 'Cervical · semana 2', progresso: 30 },
  { iniciais: 'GN', nome: 'Gabriela Nunes', plano: 'Quadril direito · semana 8', progresso: 91 },
  { iniciais: 'HT', nome: 'Helena Tavares', plano: 'Punho esquerdo · semana 2', progresso: 24 },
];

const EQUIPE = [
  { iniciais: 'PR', nome: 'Dra. Paula Reis', permissao: 'Prescreve e aprova pacientes' },
  { iniciais: 'ML', nome: 'Marcos Lima', permissao: 'Prescreve' },
];

const MENU: { icone: NomeSimbolo; rotulo: string }[] = [
  { icone: 'groups', rotulo: 'Pacientes' },
  { icone: 'clinical_notes', rotulo: 'Tratamentos' },
  { icone: 'admin_panel_settings', rotulo: 'Equipe e permissões' },
  { icone: 'history', rotulo: 'Histórico' },
];

const EVENTOS: { icone: NomeSimbolo; quem: string; oque: string; quando: string }[] = [
  { icone: 'sports_esports', quem: 'Ana', oque: 'concluiu a série 3', quando: 'agora' },
  { icone: 'reviews', quem: 'Bruno', oque: 'deu nota 4 ao treino', quando: '12 min' },
  { icone: 'clinical_notes', quem: 'Paula', oque: 'ajustou um plano', quando: '1 h' },
];

/**
 * O painel de gestão da clínica, no notebook do hero. Mostra o que a página
 * promete, sem um número agregado: a lista de pacientes com o estado de cada
 * um, o pedido de vínculo esperando aprovação, o que acabou de acontecer, ao
 * vivo, e a equipe com a permissão de cada profissional.
 *
 * A grade se resolve pela largura do PRÓPRIO mock (`@container`), não da tela:
 * o notebook encolhe no celular, e ali só a lista cabe legível.
 */
function MockPainel() {
  return (
    <div className={`${styles.tela} ${styles.gestao}`}>
      <div className={styles.gestaoGrade}>
        <div className={styles.menu}>
          <span className={styles.menuMarca}>
            <PlayMark size={13} />
          </span>
          {MENU.map((item, i) => (
            <span key={item.rotulo} className={styles.menuItem} data-ativo={i === 0 || undefined}>
              <Simbolo nome={item.icone} cheio={i === 0} />
              <span className={styles.menuRotulo}>{item.rotulo}</span>
            </span>
          ))}
        </div>

        <div className={styles.principal}>
          <div className={styles.linhaTopo}>
            <p className={styles.tituloPainel}>Pacientes</p>
            <span className={styles.seguro}>
              <Simbolo nome="visibility_off" />
              Modo seguro
              <span className={styles.chave} />
            </span>
          </div>

          <ul className={styles.pacientes}>
            {PACIENTES.map((p) => (
              <li key={p.nome} className={styles.paciente}>
                <span className={styles.avatar}>{p.iniciais}</span>
                <span className={styles.pacienteInfo}>
                  <span className={styles.pacienteNome}>{p.nome}</span>
                  <span className={styles.pacientePlano}>{p.plano}</span>
                </span>
                <span className={styles.pacienteBarra}>
                  <span style={{ width: `${p.progresso}%` }} />
                </span>
                <span className={p.parado ? styles.chipDourado : styles.chip}>
                  {p.parado ? '2 dias parado' : 'Em dia'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.lateral}>
          <div className={styles.pedido}>
            <p className={styles.rotulo}>Pedido de vínculo</p>
            <div className={styles.paciente}>
              <span className={styles.avatar}>EP</span>
              <span className={styles.pacienteInfo}>
                <span className={styles.pacienteNome}>Elisa Prado</span>
                <span className={styles.pacientePlano}>quer entrar na clínica</span>
              </span>
            </div>
            <div className={styles.pedidoAcoes}>
              <span className={styles.aprovar}>Aprovar</span>
              <span className={styles.recusar}>Recusar</span>
            </div>
          </div>

          <div className={styles.aoVivo}>
            <p className={styles.rotulo}>
              <span className={styles.pulso} />
              Ao vivo
            </p>
            <ul className={styles.eventos}>
              {EVENTOS.map((e) => (
                <li key={e.quem} className={styles.evento}>
                  <Simbolo nome={e.icone} />
                  <span>
                    <b>{e.quem}</b> {e.oque}
                  </span>
                  <span className={styles.quando}>{e.quando}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.aoVivo}>
            <p className={styles.rotulo}>Equipe</p>
            {EQUIPE.map((m) => (
              <div key={m.nome} className={styles.paciente}>
                <span className={styles.avatar}>{m.iniciais}</span>
                <span className={styles.pacienteInfo}>
                  <span className={styles.pacienteNome}>{m.nome}</span>
                  <span className={styles.pacientePlano}>{m.permissao}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const MOCKS: Record<TipoMock, () => React.JSX.Element> = {
  tratamento: MockTratamento,
  painel: MockPainel,
};

export function Mockup({ tipo }: { tipo: TipoMock }) {
  const Componente = MOCKS[tipo];
  return <Componente />;
}
