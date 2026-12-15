import type { CSSProperties } from 'react';
import { CabecalhoPublico } from '../../../../components/layout/CabecalhoPublico/CabecalhoPublico';
import { RodapePublico } from '../../../../components/layout/RodapePublico/RodapePublico';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';
import { useCenas } from '../../../../hooks/useCenas';
import { entradaDaDemo, type PerfilPublico } from '../../../../lib/demo/sessao';
import styles from './EscolhaDaDemoPage.module.css';

const ordem = (n: number) => ({ '--ordem': n }) as CSSProperties;

const OPCOES: Array<{ perfil: PerfilPublico; icone: NomeSimbolo; titulo: string; texto: string }> = [
  {
    perfil: 'paciente',
    icone: 'physical_therapy',
    titulo: 'Paciente',
    texto: 'Marina faz acompanhamento em três clínicas. Faça um exercício com ela.',
  },
  {
    perfil: 'profissional',
    icone: 'clinical_notes',
    titulo: 'Profissional',
    texto: 'Rafael atua em três clínicas, com um cargo diferente em cada uma.',
  },
];

/**
 * A porta da demonstração (spec/frontend/demo.md, "Entrada e saída"): quem a
 * pessoa quer ser. Cada escolha é um link de carga completa, porque o cliente do
 * Supabase decide na carga se lê a sessão real, e na demo ele não lê.
 */
export function EscolhaDaDemoPage() {
  useCenas();
  return (
    <div className={styles.pagina}>
      <a href="#escolha" className="skip-link">
        Pular para a escolha
      </a>
      <CabecalhoPublico />

      <main id="escolha" className={styles.conteudo}>
        <header className={styles.abertura} data-cena data-flutua>
          <h1 className={styles.titulo}>
            <TextoFlutuante partes={['Veja o ClinPlaY por dentro']} />
          </h1>
          <p className={styles.resumo} data-entra="subir" style={ordem(1)}>
            São as telas do sistema, com dados fictícios. Nada do que você fizer aqui é guardado.
          </p>
        </header>

        <ul className={styles.opcoes} data-cena data-flutua>
          {OPCOES.map((o, i) => (
            <li key={o.perfil} data-entra="subir" style={ordem(i + 1)}>
              <a href={entradaDaDemo(o.perfil)} className={styles.opcao}>
                <span className={styles.icone}>
                  <Simbolo nome={o.icone} tamanho={1.75} />
                </span>
                <span className={styles.nome}>{o.titulo}</span>
                <span className={styles.texto}>{o.texto}</span>
                <span className={styles.entrar}>
                  Entrar como {o.titulo.toLowerCase()}
                  <Simbolo nome="chevron_right" tamanho={1.15} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </main>

      <RodapePublico />
    </div>
  );
}
