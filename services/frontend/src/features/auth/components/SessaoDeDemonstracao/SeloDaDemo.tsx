import { useContext } from 'react';
import { PlayMark } from '../../../../components/ui/icons';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useDivulgacao } from '../../../../hooks/useDivulgacao';
import { entradaDaDemo, SAIDA_DA_DEMO } from '../../../../lib/demo/sessao';
import { DemoContexto } from './contexto';
import styles from './SeloDaDemo.module.css';

/**
 * O aviso da demonstração, ao lado da marca no cabeçalho: uma pílula navy curta
 * ("Demo", com o play da marca) que não se confunde com a tela e não cobre nada.
 * Tocada, abre o que o selo fixo do canto dizia e oferecia: os dados são
 * fictícios, ver como o outro perfil, criar conta e sair (sair e trocar
 * recarregam a página, porque o cliente do Supabase decide na carga se lê a
 * sessão real). Fora da demonstração, não aparece.
 */
/**
 * `ancora`: em quem o painel se apoia. `marca` (o padrão) é o invólucro da marca
 * e do selo no cabeçalho, com `position: relative`; `selo` é a própria pílula,
 * com o painel centrado embaixo dela, para as telas de conta (centradas, sem
 * cabeçalho).
 */
export function SeloDaDemo({ ancora = 'marca' }: { ancora?: 'marca' | 'selo' }) {
  const demo = useContext(DemoContexto);
  const d = useDivulgacao();
  if (!demo) return null;

  const outro = demo.nome === 'paciente' ? 'profissional' : 'paciente';
  const acoes: Array<{ href: string; icone: NomeSimbolo; texto: string }> = demo.publico
    ? [
        { href: entradaDaDemo(outro), icone: 'person', texto: `Ver como ${outro}` },
        { href: `${SAIDA_DA_DEMO}#comecar`, icone: 'person_add', texto: 'Criar conta' },
        { href: SAIDA_DA_DEMO, icone: 'close', texto: 'Sair da demonstração' },
      ]
    : [{ href: SAIDA_DA_DEMO, icone: 'close', texto: 'Sair do teste' }];

  return (
    <div className={styles.area} data-ancora={ancora} ref={d.areaRef}>
      <button type="button" className={styles.selo} onClick={d.alternar} {...d.gatilho}>
        <PlayMark size={12} aria-hidden="true" className={styles.marca} />
        <span className={styles.rotulo}>{demo.publico ? 'Demo' : 'Teste'}</span>
        <span className="sr-only">: dados fictícios. Ver opções</span>
      </button>

      <div className={styles.painel} {...d.painel}>
        <p className={styles.aviso}>
          {demo.publico ? (
            'Demonstração com dados fictícios. Nada aqui é de verdade.'
          ) : demo.conhecido ? (
            <>
              Perfil de teste: <strong>{demo.nome}</strong>
            </>
          ) : (
            <>Perfil desconhecido: {demo.nome}</>
          )}
        </p>
        <ul className={styles.lista}>
          {acoes.map((a) => (
            <li key={a.texto}>
              <a href={a.href} className={styles.acao}>
                <Simbolo nome={a.icone} tamanho={1.1} className={styles.icone} />
                {a.texto}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
