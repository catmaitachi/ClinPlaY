import { useEffect, useState } from 'react';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDaBusca, mensagemDeErro, pedirVinculo, type ClinicaPublica } from '../../api';
import styles from '../formularios.module.css';

function Resultado({ c, aoPedir }: { c: ClinicaPublica; aoPedir: () => void }) {
  const acao = useAcao(mensagemDeErro);
  async function pedir() {
    const r = await acao.executar(() => pedirVinculo(c.id), '');
    if (r.ok) aoPedir();
  }
  return (
    <li className={styles.resultado}>
      <Simbolo nome="domain" tamanho={1.3} className={styles.icone} />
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
 * a busca mostra "Pedido enviado".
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
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Entrar em uma clínica</h1>
        <p className={styles.resumo}>Procure pelo nome, cidade, especialidade ou tag. A clínica aprova o seu pedido.</p>
      </header>

      <div className={styles.busca} role="search">
        <TextField
          label="Procurar clínica"
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          icon={<Simbolo nome="search" tamanho={1.2} />}
          autoFocus
        />
      </div>

      {resultado.erro && <Callout tom="erro">{resultado.erro}</Callout>}
      {clinicas && clinicas.length === 0 && <p className={styles.vazio}>Nenhuma clínica pública encontrada com esse termo.</p>}
      {clinicas && clinicas.length > 0 && (
        <ul className={styles.resultados} aria-live="polite">
          {clinicas.map((c) => (
            <Resultado key={c.id} c={c} aoPedir={resultado.recarregar} />
          ))}
        </ul>
      )}

      <ButtonLink to="/dashboard" variant="link" inline>
        Voltar
      </ButtonLink>
    </div>
  );
}
