import { useEffect, useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDaBusca, mensagemDeErro, pedirVinculo, type ClinicaPublica } from '../../api';
import { BarraDaAba } from '../../components/BarraDaAba/BarraDaAba';
import styles from '../formularios.module.css';

function Resultado({ c, aoPedir }: { c: ClinicaPublica; aoPedir: () => void }) {
  const acao = useAcao(mensagemDeErro);
  async function pedir() {
    const r = await acao.executar(() => pedirVinculo(c.id), '');
    if (r.ok) aoPedir();
  }
  return (
    <li className={styles.resultado}>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome="domain" tamanho={1.2} />
      </span>
      <span className={styles.texto}>
        <span className={styles.nome}>{c.nome}</span>
        <span className={styles.detalhe}>
          {c.especialidade} · {c.cidade}, {c.uf} · @{c.tag}
        </span>
        {acao.erro && (
          <span className={styles.erro} role="alert">
            {acao.erro}
          </span>
        )}
      </span>
      {c.pedidoEnviado ? (
        <span className={styles.enviado}>
          <Simbolo nome="check" tamanho={1.05} />
          Pedido enviado
        </span>
      ) : (
        <button type="button" className={styles.pedir} onClick={() => void pedir()} disabled={acao.enviando}>
          Pedir para entrar
        </button>
      )}
    </li>
  );
}

/**
 * Procurar uma clínica pública e pedir para entrar (CLI-07, CLI-09). O pedido só
 * vira vínculo quando alguém da clínica com a permissão aprovar (CLI-10); até lá,
 * a busca mostra "Pedido enviado". A volta fica no menu lateral.
 */
export function ProcurarClinicaPage() {
  const [texto, setTexto] = useState('');
  const [busca, setBusca] = useState('');
  const resultado = useConsulta<ClinicaPublica[]>(caminhoDaBusca(busca), mensagemDeErro);
  const clinicas = useUltimoValor(resultado.dados);

  // Espera a pessoa parar de digitar: uma busca por tecla seria uma ida ao servidor por letra.
  useEffect(() => {
    const t = window.setTimeout(() => setBusca(texto.trim()), 250);
    return () => window.clearTimeout(t);
  }, [texto]);

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Entrar em clínica"
        busca={{ rotulo: 'Procurar clínica', placeholder: 'Nome, cidade, especialidade ou tag', valor: texto, aoMudar: setTexto }}
      />

      {resultado.erro && <Callout tom="erro">{resultado.erro}</Callout>}
      {clinicas && clinicas.length === 0 && <p className={styles.vazio}>Nenhuma clínica pública encontrada com esse termo.</p>}
      {clinicas && clinicas.length > 0 && (
        <ul className={styles.resultados} aria-live="polite">
          {clinicas.map((c) => (
            <Resultado key={c.id} c={c} aoPedir={resultado.recarregar} />
          ))}
        </ul>
      )}
    </div>
  );
}
