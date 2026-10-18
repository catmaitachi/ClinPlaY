import { useEffect, useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { MenuUsuario } from '../../../../components/layout/CabecalhoApp/MenuUsuario';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { ROTULO_PAPEL } from '../../../profile/constants';
import { CAMINHO_MINHAS_CLINICAS, caminhoDoAoVivo, caminhoDoPainel, mensagemDeErro } from '../../api';
import { lembrarClinicaAtiva } from '../../clinicaAtiva';
import { AbasDoCelular } from '../../components/AbasDoCelular/AbasDoCelular';
import { MenuDaClinica } from '../../components/MenuDaClinica/MenuDaClinica';
import { SeletorDeClinica } from '../../components/SeletorDeClinica/SeletorDeClinica';
import { TrilhoAoVivo } from '../../components/TrilhoAoVivo/TrilhoAoVivo';
import { ContextoDaClinica, type ClinicaAberta } from '../../contexto';
import type { MinhaClinica, PainelDaClinica } from '../../types';
import { useAoVivo } from '../../useAoVivo';
import styles from './PainelProfissional.module.css';

const CHAVE_RECOLHIDO = 'clinplay:menu-recolhido';

function lerRecolhido() {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDO) === '1';
  } catch {
    return false;
  }
}

/**
 * O painel do profissional, sempre dentro de UMA clínica (decisão F12): o
 * cabeçalho com a marca, o seletor de clínica e o retrato; o menu lateral com o
 * que o cargo libera; o conteúdo no meio; e o trilho ao vivo à direita, com o que
 * acabou de acontecer, os pedidos e as consultas de hoje.
 *
 * Desktop primeiro. Entre 60rem e 75rem o menu fica só nos ícones; abaixo de
 * 60rem ele vira abas embaixo e o trilho vira a aba "Ao vivo".
 */
export function PainelProfissional() {
  const { clinicaId = '' } = useParams();
  const { usuario, sair } = useAuth();
  const clinicasConsulta = useConsulta<MinhaClinica[]>(CAMINHO_MINHAS_CLINICAS, mensagemDeErro);
  const painelConsulta = useConsulta<PainelDaClinica>(caminhoDoPainel(clinicaId), mensagemDeErro);
  const clinicas = useUltimoValor(clinicasConsulta.dados);
  const ultimoPainel = useUltimoValor(painelConsulta.dados);
  // Trocou de clínica: o painel da anterior não aparece com o nome da nova.
  const painel = ultimoPainel?.clinica.id === clinicaId ? ultimoPainel : null;
  const [recolhido, setRecolhido] = useState(lerRecolhido);

  const recarregarDados = () => {
    painelConsulta.recarregar();
    clinicasConsulta.recarregar();
  };
  const { aoVivo, novos, reler } = useAoVivo(caminhoDoAoVivo(clinicaId), recarregarDados);

  useEffect(() => {
    lembrarClinicaAtiva(clinicaId);
  }, [clinicaId]);

  function alternarMenu() {
    setRecolhido((v) => {
      try {
        localStorage.setItem(CHAVE_RECOLHIDO, v ? '0' : '1');
      } catch {
        /* sem armazenamento, a escolha vale até recarregar */
      }
      return !v;
    });
  }

  if (!usuario) return null;

  const aberta: ClinicaAberta = {
    clinicaId,
    clinicas,
    painel,
    aoVivo,
    novos,
    carregando: !painel && painelConsulta.carregando,
    erro: painel ? '' : painelConsulta.erro,
    recarregar: () => {
      recarregarDados();
      reler();
    },
  };
  const clinicaAtual = clinicas?.find((c) => c.id === clinicaId) ?? painel?.clinica ?? null;

  return (
    <ContextoDaClinica.Provider value={aberta}>
      <div className={styles.painel} data-recolhido={recolhido || undefined}>
        <a href="#conteudo-clinica" className="skip-link">
          Pular para o conteúdo
        </a>

        <header className={styles.cabeca}>
          {/* A marca leva ao início, que abre a última clínica (ou o "criar ou entrar"). */}
          <Link to="/dashboard" className={styles.marca} aria-label="ClinPlaY, início">
            <LogoHorizontal height={32} />
          </Link>
          <div className={styles.acoes}>
            <SeletorDeClinica atual={clinicaAtual} clinicas={clinicas ?? []} />
            <MenuUsuario nome={usuario.nome} papel={ROTULO_PAPEL[usuario.papel]} avatar={usuario.avatar} onSair={() => void sair()} />
          </div>
        </header>

        <nav className={styles.menu} aria-label="Menu da clínica">
          <MenuDaClinica recolhido={recolhido} aoAlternar={alternarMenu} />
        </nav>

        <main id="conteudo-clinica" className={styles.conteudo}>
          <Outlet />
        </main>

        <aside className={styles.trilho} aria-label="Ao vivo na clínica">
          <TrilhoAoVivo />
        </aside>

        <AbasDoCelular />
      </div>
    </ContextoDaClinica.Provider>
  );
}
