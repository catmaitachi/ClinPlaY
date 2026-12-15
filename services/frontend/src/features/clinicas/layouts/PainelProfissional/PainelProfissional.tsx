import { useEffect, useState } from 'react';
import { Outlet, useParams } from 'react-router-dom';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { CAMINHO_MINHAS_CLINICAS, caminhoDoAoVivo, caminhoDoPainel, mensagemDeErro } from '../../api';
import { lembrarClinicaAtiva } from '../../clinicaAtiva';
import { AbasDoCelular } from '../../components/AbasDoCelular/AbasDoCelular';
import { CabecaDoPainel } from '../../components/CabecaDoPainel/CabecaDoPainel';
import { MenuDaClinica } from '../../components/MenuDaClinica/MenuDaClinica';
import { PosseRecebida } from '../../components/PosseRecebida/PosseRecebida';
import { TrilhoAoVivo } from '../../components/TrilhoAoVivo/TrilhoAoVivo';
import { ContextoDaClinica, type ClinicaAberta } from '../../contexto';
import type { MinhaClinica, PainelDaClinica } from '../../types';
import { useAoVivo } from '../../useAoVivo';
import styles from './PainelProfissional.module.css';

const CHAVE_RECOLHIDO = 'clinplay:menu-recolhido';
const CHAVE_TRILHO_RECOLHIDO = 'clinplay:trilho-recolhido';

function lerRecolhido(chave: string) {
  try {
    return localStorage.getItem(chave) === '1';
  } catch {
    return false;
  }
}

/** Recolher e expandir uma lateral, com a escolha lembrada neste navegador. */
function useLateral(chave: string) {
  const [recolhida, setRecolhida] = useState(() => lerRecolhido(chave));
  function alternar() {
    setRecolhida((v) => {
      try {
        localStorage.setItem(chave, v ? '0' : '1');
      } catch {
        /* sem armazenamento, a escolha vale até recarregar */
      }
      return !v;
    });
  }
  return [recolhida, alternar] as const;
}

/**
 * O painel do profissional, sempre dentro de UMA clínica (decisão F12): o
 * cabeçalho com a marca, o seletor de clínica e o retrato; o menu lateral com o
 * que o cargo libera; o conteúdo no meio; e o trilho ao vivo à direita, com o que
 * acabou de acontecer, os pedidos e as consultas de hoje. O menu recolhe pelo pé
 * dele; o trilho, pelo botão no canto do cabeçalho, acima dele.
 *
 * Desktop primeiro. Entre 60rem e 75rem o menu fica só nos ícones; abaixo de
 * 60rem ele vira abas embaixo e o trilho vira a aba "Ao vivo".
 */
export function PainelProfissional() {
  const { clinicaId = '' } = useParams();
  const { usuario } = useAuth();
  const clinicasConsulta = useConsulta<MinhaClinica[]>(CAMINHO_MINHAS_CLINICAS, mensagemDeErro);
  const painelConsulta = useConsulta<PainelDaClinica>(caminhoDoPainel(clinicaId), mensagemDeErro);
  const clinicas = useUltimoValor(clinicasConsulta.dados);
  const ultimoPainel = useUltimoValor(painelConsulta.dados);
  // Trocou de clínica: o painel da anterior não aparece com o nome da nova.
  const painel = ultimoPainel?.clinica.id === clinicaId ? ultimoPainel : null;
  const [recolhido, alternarMenu] = useLateral(CHAVE_RECOLHIDO);
  const [trilhoRecolhido, alternarTrilho] = useLateral(CHAVE_TRILHO_RECOLHIDO);

  const recarregarDados = () => {
    painelConsulta.recarregar();
    clinicasConsulta.recarregar();
  };
  const { aoVivo, novos, reler } = useAoVivo(caminhoDoAoVivo(clinicaId), recarregarDados);

  useEffect(() => {
    lembrarClinicaAtiva(clinicaId);
  }, [clinicaId]);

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
      <div className={styles.painel} data-painel data-recolhido={recolhido || undefined} data-trilho-recolhido={trilhoRecolhido || undefined}>
        <a href="#conteudo-clinica" className="skip-link">
          Pular para o conteúdo
        </a>

        <header className={styles.cabeca}>
          <CabecaDoPainel
            atual={clinicaAtual}
            clinicas={clinicas ?? []}
            trilho={{ recolhido: trilhoRecolhido, aoAlternar: alternarTrilho, novidade: novos.size > 0, controla: 'trilho-ao-vivo' }}
          />
        </header>

        <nav className={styles.menu} aria-label="Menu da clínica">
          <MenuDaClinica recolhido={recolhido} aoAlternar={alternarMenu} />
        </nav>

        <main id="conteudo-clinica" className={styles.conteudo}>
          <PosseRecebida key={`posse-${clinicaId}`} />
          <Outlet key={clinicaId} />
        </main>

        <aside id="trilho-ao-vivo" className={styles.trilho} aria-label="Ao vivo na clínica" inert={trilhoRecolhido}>
          <TrilhoAoVivo />
        </aside>

        <AbasDoCelular />
      </div>
    </ContextoDaClinica.Provider>
  );
}
