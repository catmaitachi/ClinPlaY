import type { ReactNode } from 'react';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { MapaDeAreas } from '../../../../../components/ui/MapaDeAreas/MapaDeAreas';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { useClinicaAtual } from '../../../hooks/useClinica';
import { GRUPOS_GESTAO } from '../../constants';
import styles from '../../gestao.module.css';

/* Os ícones ficam AQUI e não em `constants.ts`: aquele arquivo é dado, e JSX dentro dele o
   transformaria em componente disfarçado. */
const ICONES: Record<string, ReactNode> = {
  descontos: <Simbolo nome="money_off" tamanho={1.25} />,
  beneficios: <Simbolo nome="redeem" tamanho={1.25} />,
  calculo: <Simbolo nome="calculate" tamanho={1.25} />,
  rescisoes: <Simbolo nome="work_off" tamanho={1.25} />,
  fechamento: <Simbolo nome="lock" tamanho={1.25} />,
  contracheques: <Simbolo nome="picture_as_pdf" tamanho={1.25} />,
  pacientes: <Simbolo nome="person" tamanho={1.25} />,
  equipe: <Simbolo nome="badge" tamanho={1.25} />,
  historico: <Simbolo nome="history" tamanho={1.25} />,
  horarios: <Simbolo nome="calendar_month" tamanho={1.25} />,
  estatisticas: <Simbolo nome="monitoring" tamanho={1.25} />,
  ranking: <Simbolo nome="leaderboard" tamanho={1.25} />,
};

/**
 * A página do gerente da clínica: o mapa do que ele administra ali.
 *
 * Gerente não é papel de conta, é permissão no vínculo (`docs/claude/clinica-exercicios-tratamentos.md`),
 * e por isso a página mostra, de cada grupo, só as áreas que a pessoa pode abrir. O dono vê
 * as doze; quem só cuida da folha vê a folha. As áreas que ainda não existem aparecem
 * inertes, com "Em breve".
 */
export function GestaoPage() {
  const { minha, pode } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;
  const grupos = GRUPOS_GESTAO
    .map((g) => ({ ...g, areas: g.areas.filter((a) => pode(a.permissao)) }))
    .filter((g) => g.areas.length > 0);

  if (!grupos.length) {
    return <Callout tom="info">Você não administra nenhuma área desta clínica. Quem é dono concede as permissões na equipe.</Callout>;
  }

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Gestão</h2>
          <p className={styles.trilha}>O que você administra nesta clínica.</p>
        </div>
      </header>
      <div className={styles.grupos}>
        {grupos.map((g) => (
          <section key={g.id} className={styles.grupo} aria-labelledby={`grupo-${g.id}`}>
            <h3 className={styles.tituloComIcone} id={`grupo-${g.id}`}>{g.titulo}</h3>
            <MapaDeAreas
              icones={ICONES}
              areas={g.areas.map((a) => ({
                id: a.id, titulo: a.titulo, descricao: a.descricao,
                href: a.rota === undefined ? undefined : `${base}${a.rota}`,
              }))}
            />
          </section>
        ))}
      </div>
    </div>
  );
}
