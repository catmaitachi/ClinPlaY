import { Outlet } from 'react-router-dom';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useAuth } from '../../../auth/useAuth';
import { CAMINHO_MINHAS_CLINICAS, mensagemDeErro } from '../../api';
import { clinicaLembrada } from '../../clinicaAtiva';
import { CabecaDoPainel } from '../../components/CabecaDoPainel/CabecaDoPainel';
import { MenuSemClinica } from '../../components/MenuSemClinica/MenuSemClinica';
import type { MinhaClinica } from '../../types';
import styles from '../PainelProfissional/PainelProfissional.module.css';

/**
 * A casca de criar e procurar clínica: o mesmo cabeçalho e o mesmo menu lateral
 * do painel do profissional, sem o trilho ao vivo (não há clínica para
 * acompanhar). O menu leva às duas portas e de volta à última clínica aberta.
 */
export function PainelSemClinica() {
  const { usuario } = useAuth();
  const clinicas = useConsulta<MinhaClinica[]>(CAMINHO_MINHAS_CLINICAS, mensagemDeErro);
  if (!usuario) return null;
  const lista = clinicas.dados ?? [];
  const lembrada = clinicaLembrada();
  const voltarPara = lista.find((c) => c.id === lembrada) ?? lista[0] ?? null;

  return (
    <div className={styles.painel} data-sem-trilho>
      <a href="#conteudo-clinica" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className={styles.cabeca}>
        <CabecaDoPainel atual={null} clinicas={lista} />
      </header>
      <nav className={styles.menu} aria-label="Clínicas">
        <MenuSemClinica voltarPara={voltarPara} />
      </nav>
      <main id="conteudo-clinica" className={styles.conteudo}>
        <Outlet />
      </main>
    </div>
  );
}
