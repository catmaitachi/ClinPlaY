import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { LineChart } from '../../../../components/ui/LineChart/LineChart';
import { PilulaLink } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { CAMINHO_DAS_ESTATISTICAS_CONSOLIDADAS, mensagemDeErro } from '../../api';
import { Bento, CabecaDoDetalhe, Celula, Chip, NumeroGrande, Numeros, Reserva, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import { adesao, andamento, inicios, tamanho, tetoDosInicios } from '../../numerosDaClinica';
import type { EstatisticasDaClinica, EstatisticasDeVariasClinicas } from '../../types';
import styles from '../detalhe.module.css';
import proprio from './VariasClinicasPage.module.css';

/**
 * As estatísticas de várias clínicas juntas (RF22, issue #74): o total em cima, no mesmo
 * bento da aba Clínica, e embaixo uma célula por clínica com os mesmos números. Entram as
 * clínicas em que a pessoa é responsável num plano com a marca, a partir de duas; quem decide
 * é o servidor, e esta página só mostra o recado quando ele recusa.
 *
 * Mora dentro da clínica aberta (`/clinicas/:id/clinica/todas`) para manter o menu e o
 * seletor, e por isso o "Clínica" do menu continua aceso: é de lá que ela se abre.
 */
export function VariasClinicasPage() {
  const { clinicaId } = useClinicaAberta();
  const consulta = useConsulta<EstatisticasDeVariasClinicas>(CAMINHO_DAS_ESTATISTICAS_CONSOLIDADAS, mensagemDeErro);
  const r = consulta.dados;

  return (
    <div className={styles.pagina}>
      <Voltar para={`/clinicas/${clinicaId}/clinica`}>Voltar à clínica</Voltar>
      <CabecaDoDetalhe
        retrato={<Simbolo nome="domain" tamanho={1.5} />}
        titulo="Suas clínicas juntas"
        chips={r && <Chip>{r.clinicas.length} clínicas</Chip>}
      />
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {!r && !consulta.erro && <Reserva altura="20rem" rotulo="Carregando as estatísticas das clínicas" />}
      {r && (
        <>
          <Painel e={r.total} id="total" />
          <h2 className={proprio.subtitulo}>Por clínica</h2>
          {r.clinicas.map((c) => (
            <section key={c.id} className={proprio.clinica} aria-labelledby={`clinica-${c.id}`}>
              <div className={proprio.cabeca}>
                <h3 id={`clinica-${c.id}`} className={proprio.nome}>
                  {c.nome}
                </h3>
                <PilulaLink icone="chevron_right" to={`/clinicas/${c.id}/clinica`}>
                  Abrir
                </PilulaLink>
              </div>
              <Painel e={c.estatisticas} id={c.id} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}

/** Os números de uma clínica, ou do total, no bento da aba Clínica sem a ficha de dados. */
function Painel({ e, id }: { e: EstatisticasDaClinica; id: string }) {
  return (
    <Bento className={proprio.areas}>
      <Celula area="hoje" id={`${id}-hoje`} icone="today" titulo="Hoje">
        <Numeros itens={tamanho(e)} />
      </Celula>
      <Celula area="adesao" destaque={id === 'total'}>
        <NumeroGrande icone="monitoring" rotulo="Adesão média" valor={adesao(e)} detalhe="dos acompanhamentos ativos" />
      </Celula>
      <Celula area="andamento" id={`${id}-andamento`} icone="clinical_notes" titulo="Andamento">
        <Numeros itens={andamento(e)} />
      </Celula>
      <Celula area="inicios" id={`${id}-inicios`} icone="trending_up" titulo="Inícios por mês">
        <LineChart
          preencher
          rotulo="Acompanhamentos iniciados por mês, nos últimos doze meses"
          pontos={inicios(e)}
          maximo={tetoDosInicios(e)}
          marcas={[0, tetoDosInicios(e)]}
          vazio="Nenhum acompanhamento começou ainda."
        />
      </Celula>
      <Celula area="quem" id={`${id}-quem`} icone="badge" titulo="Quem atende">
        <BarChart
          unidade="ativos"
          vazio="Ninguém atende ainda."
          dados={e.porProfissional.map((p) => ({ id: p.vinculoId, rotulo: p.nome, valor: p.ativos, detalhe: `${p.finalizados} finalizados` }))}
        />
      </Celula>
    </Bento>
  );
}
