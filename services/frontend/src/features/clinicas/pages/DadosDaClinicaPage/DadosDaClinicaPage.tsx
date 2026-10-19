import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { editarClinica } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import styles from '../detalhe.module.css';
import proprio from './DadosDaClinicaPage.module.css';

/** O fuso como a pessoa o lê. A clínica nasce no horário de Brasília (CLI-Q1). */
const FUSOS: Record<string, string> = { 'America/Sao_Paulo': 'Horário de Brasília' };

/**
 * A clínica (CLI-04, CLI-05, CLI-06), no molde dos detalhes, como o paciente e
 * o profissional: a cabeça com o nome, a tag e a visibilidade na busca; no
 * quadro, o tamanho dela hoje (contagens reais, não metas, uma por linha, cada
 * uma levando à aba dela) e, na ficha ao lado, os dados e o responsável. Quem tem a permissão de clínica edita numa janela que desce do topo. Plano e conta de recebimento são do
 * responsável e chegam com os módulos de assinatura e pagamento.
 */
export function DadosDaClinicaPage() {
  const { painel, clinicaId, recarregar } = useClinicaAberta();
  const [editando, setEditando] = useState(false);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.item}`);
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
      <CabecaDoDetalhe
        retrato={<Simbolo nome="domain" tamanho={1.5} />}
        titulo={clinica.nome}
        chips={
          <>
            <Chip>@{dados.tag}</Chip>
            <Chip tom={dados.publica ? 'ok' : undefined}>{dados.publica ? 'Aparece na busca' : 'Fora da busca'}</Chip>
          </>
        }
        acoes={
          <Pilula icone="edit" onClick={() => setEditando(true)}>
            Editar
          </Pilula>
        }
      />

      <Dialogo aberto={editando} titulo="Editar a clínica" largura="largo" aoFechar={() => setEditando(false)}>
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
          naJanela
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
      </Dialogo>

      <DuasColunas
        lado={
          <Ficha
            titulo="Dados"
            icone="domain"
            itens={[
              { rotulo: 'Especialidade', valor: clinica.especialidade },
              { rotulo: 'Cidade', valor: `${clinica.cidade}, ${clinica.uf}` },
              { rotulo: 'CNPJ', valor: dados.cnpj ?? 'Sem CNPJ' },
              { rotulo: 'Fuso', valor: FUSOS[dados.fuso] ?? dados.fuso },
              { rotulo: 'Responsável', valor: dados.responsavel },
            ]}
          />
        }
      >
        <Bloco id="clinica-hoje" icone="monitoring" titulo="Hoje">
          <ul ref={realce.ref} className={`${styles.lista} ${realce.classe}`}>
            {numeros.map((n) => {
              const conteudo = (
                <>
                  <span className={proprio.icone} aria-hidden="true">
                    <Simbolo nome={n.icone} tamanho={1.15} />
                  </span>
                  <span className={styles.itemNome}>{n.rotulo}</span>
                  <span className={proprio.valor}>{n.valor}</span>
                </>
              );
              return (
                <li key={n.rotulo}>
                  {n.para ? (
                    <Link to={`/clinicas/${clinicaId}/${n.para}`} className={`${styles.item} ${proprio.numero}`}>
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={`${styles.item} ${proprio.numero}`}>{conteudo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Bloco>
      </DuasColunas>
    </div>
  );
}
