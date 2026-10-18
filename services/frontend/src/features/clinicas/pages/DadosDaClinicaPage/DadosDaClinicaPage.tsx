import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { editarClinica } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import { useClinicaAberta } from '../../contexto';
import styles from '../detalhe.module.css';
import proprio from './DadosDaClinicaPage.module.css';

/** O fuso como a pessoa o lê. A clínica nasce no horário de Brasília (CLI-Q1). */
const FUSOS: Record<string, string> = { 'America/Sao_Paulo': 'Horário de Brasília' };

/**
 * A clínica (CLI-04, CLI-05, CLI-06): os dados, a visibilidade na busca, quem é o
 * responsável e o tamanho dela hoje (contagens reais, não metas). Quem tem a
 * permissão de clínica edita ali mesmo. Plano e conta de recebimento são do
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
    { rotulo: 'Em tratamento', valor: dados.contagens.tratamentosAtivos, icone: 'clinical_notes' },
    { rotulo: 'Exercícios', valor: dados.contagens.exercicios, icone: 'physical_therapy', para: painel.exercicios && 'exercicios' },
  ];

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <span className={styles.avatar} aria-hidden="true">
          <Simbolo nome="domain" tamanho={1.5} />
        </span>
        <div className={styles.identidade}>
          <h1 className={styles.titulo}>{clinica.nome}</h1>
          <div className={styles.chips}>
            <span className={styles.chip}>{clinica.especialidade}</span>
            <span className={styles.chip}>
              {clinica.cidade}, {clinica.uf}
            </span>
            <span className={styles.chip} data-tom={dados.publica ? 'ok' : undefined}>
              {dados.publica ? 'Aparece na busca' : 'Privada'}
            </span>
          </div>
        </div>
        {!editando && (
          <Button type="button" variant="link" inline onClick={() => setEditando(true)}>
            Editar
          </Button>
        )}
      </header>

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
            </dl>
          </section>

          <section className={styles.bloco} aria-labelledby="busca-da-clinica">
            <h2 id="busca-da-clinica" className={styles.subtitulo}>
              Na busca de clínicas
            </h2>
            <p className={styles.texto}>
              {dados.publica
                ? 'A clínica aparece na busca. Pacientes e profissionais acham e pedem para entrar; cada pedido passa por quem tem a permissão.'
                : 'A clínica não aparece na busca. Só entra quem for convidado.'}
            </p>
          </section>

          <section className={styles.bloco} aria-labelledby="responsavel-da-clinica">
            <h2 id="responsavel-da-clinica" className={styles.subtitulo}>
              Responsável
            </h2>
            <p className={styles.texto}>{dados.responsavel}. Tem todas as permissões e é quem cuida do plano e da conta de recebimento.</p>
          </section>
        </>
      )}
    </div>
  );
}
