import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { CampoDeBusca } from '../../../../components/ui/CampoDeBusca/CampoDeBusca';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDaBusca, criarClinica, mensagemDeErro, pedirVinculo, type ClinicaPublica } from '../../api';
import { FormularioDaClinica } from '../FormularioDaClinica/FormularioDaClinica';
import styles from './PortasDaClinica.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

export type Porta = 'criar' | 'entrar';

type Props = { porta: Porta | null; aoFechar: () => void };

/**
 * As duas portas para uma clínica, criar a própria ou pedir para entrar numa
 * pública, como janelas que descem do topo (sexta rodada: antes eram páginas com
 * casca própria). Quem abre é o seletor de clínica e o início sem clínica.
 */
export function PortasDaClinica({ porta, aoFechar }: Props) {
  return (
    <>
      <Dialogo aberto={porta === 'criar'} titulo="Criar clínica" largura="largo" aoFechar={aoFechar}>
        <CriarClinica aoFechar={aoFechar} />
      </Dialogo>
      <Dialogo aberto={porta === 'entrar'} titulo="Entrar em clínica" aoFechar={aoFechar}>
        <EntrarEmClinica />
      </Dialogo>
    </>
  );
}

/** Criar a própria clínica (CLI-01, CLI-04): quem cria vira o responsável, e ela nasce privada. */
function CriarClinica({ aoFechar }: { aoFechar: () => void }) {
  const navigate = useNavigate();
  return (
    <div className={styles.criar}>
      <p className={styles.nota}>Você vira o responsável. A clínica nasce privada e começa a receber pacientes quando tiver um plano.</p>
      <FormularioDaClinica
        inicial={{ nome: '', cnpj: '', tag: '', uf: '', cidade: '', especialidade: '', publica: false }}
        comVisibilidade={false}
        tagSegueONome
        naJanela
        rotuloEnviar="Criar clínica"
        enviar={criarClinica}
        aoConcluir={(criada) => {
          aoFechar();
          navigate(`/clinicas/${criada.id}/tratamentos`);
        }}
        cancelar={
          <Button type="button" variant="link" inline onClick={aoFechar}>
            Cancelar
          </Button>
        }
      />
    </div>
  );
}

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
 * a busca mostra "Pedido enviado".
 */
function EntrarEmClinica() {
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
    <div className={styles.entrar}>
      <CampoDeBusca rotulo="Procurar clínica" placeholder="Nome, cidade, especialidade ou tag" valor={texto} aoMudar={setTexto} />
      {resultado.erro && <Callout tom="erro">{resultado.erro}</Callout>}
      {clinicas && clinicas.length === 0 && <SemResultado termo={busca} aoLimparBusca={() => setTexto('')} dica="Tente a cidade, uma especialidade ou só parte do nome. Só clínicas públicas aparecem aqui." />}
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
