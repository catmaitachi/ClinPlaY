import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { editarClinica } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import { BarraDaAba } from '../../components/BarraDaAba/BarraDaAba';
import { useClinicaAberta } from '../../contexto';
import styles from '../detalhe.module.css';
import proprio from './DadosDaClinicaPage.module.css';

/** O fuso como a pessoa o lê. A clínica nasce no horário de Brasília (CLI-Q1). */
const FUSOS: Record<string, string> = { 'America/Sao_Paulo': 'Horário de Brasília' };

/**
 * A clínica (CLI-04, CLI-05, CLI-06): o tamanho dela hoje (contagens reais, não
 * metas, cada uma levando à aba dela) e a ficha, com a visibilidade na busca e o
 * responsável. Quem tem a permissão de clínica edita ali mesmo. Plano e conta de recebimento são do
 * responsável e chegam com os módulos de assinatura e pagamento.
 */
export function DadosDaClinicaPage() {
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [editando, setEditando] = useState(false);
  if (!painel) return null;
  if (!painel.dados) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const { clinica, dados } = painel;

  const numeros: Array<{ rotulo: string; valor: number; icone: NomeSimbolo; para?: string }> = [
    { rotulo: 'Profissionais', valor: dados.contagens.profissionais, icone: 'badge', para: painel.equipe && 'profissionais' },
    { rotulo: 'Pacientes', valor: dados.contagens.pacientes, icone: 'groups', para: painel.pacientes && 'pacientes' },
    { rotulo: 'Acompanhamentos', valor: dados.contagens.tratamentosAtivos, icone: 'clinical_notes', para: 'tratamentos' },
    { rotulo: 'Exercícios', valor: dados.contagens.exercicios, icone: 'physical_therapy', para: painel.exercicios && 'exercicios' },
  ];

  return (
    <div className={styles.pagina}>
      <BarraDaAba titulo="Clínica">
        {!editando && (
          <Button type="button" variant="link" inline onClick={() => setEditando(true)}>
            <Simbolo nome="edit" tamanho={1.05} />
            Editar
          </Button>
        )}
      </BarraDaAba>

      {editando ? (
        <FormularioDaClinica
          inicial={{
            nome: clinica.nome,
            cnpj: dados.cnpj ?? '',
            tag: dados.tag,
            uf: clinica.uf,
            cidade: clinica.cidade,
            especialidade: clinica.especialidade,
            publica: dados.publica,
          }}
          comVisibilidade
          tagSegueONome={false}
          rotuloEnviar="Salvar dados"
          enviar={(edicao) => editarClinica(clinicaId, edicao)}
          aoConcluir={() => {
            setEditando(false);
            recarregar();
          }}
          cancelar={
            <Button type="button" variant="link" inline onClick={() => setEditando(false)}>
              Cancelar
            </Button>
          }
        />
      ) : (
        <>
          <ul className={proprio.numeros}>
            {numeros.map((n) => {
              const conteudo = (
                <>
                  <Simbolo nome={n.icone} tamanho={1.2} className={proprio.icone} />
                  <span className={proprio.valor}>{n.valor}</span>
                  <span className={proprio.rotulo}>{n.rotulo}</span>
                </>
              );
              return (
                <li key={n.rotulo}>
                  {n.para ? (
                    <Link to={`/clinicas/${clinicaId}/${n.para}`} className={proprio.numero} data-clicavel>
                      {conteudo}
                    </Link>
                  ) : (
                    <span className={proprio.numero}>{conteudo}</span>
                  )}
                </li>
              );
            })}
          </ul>

          <section className={styles.bloco} aria-labelledby="dados-da-clinica">
            <h2 id="dados-da-clinica" className={styles.subtitulo}>
              Dados
            </h2>
            <dl className={styles.ficha}>
              <div>
                <dt>Nome</dt>
                <dd>{clinica.nome}</dd>
              </div>
              <div>
                <dt>Tag</dt>
                <dd>@{dados.tag}</dd>
              </div>
              <div>
                <dt>CNPJ</dt>
                <dd>{dados.cnpj ?? 'Sem CNPJ'}</dd>
              </div>
              <div>
                <dt>Especialidade</dt>
                <dd>{clinica.especialidade}</dd>
              </div>
              <div>
                <dt>Cidade</dt>
                <dd>
                  {clinica.cidade}, {clinica.uf}
                </dd>
              </div>
              <div>
                <dt>Fuso horário</dt>
                <dd>{FUSOS[dados.fuso] ?? dados.fuso}</dd>
              </div>
              <div>
                <dt>Na busca de clínicas</dt>
                <dd>{dados.publica ? 'Aparece' : 'Não aparece'}</dd>
              </div>
              <div>
                <dt>Responsável</dt>
                <dd>{dados.responsavel}</dd>
              </div>
            </dl>
          </section>
        </>
      )}
    </div>
  );
}
