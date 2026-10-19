import { useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../../components/ui/SelectField/SelectField';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { competenciaAtual, nomeDaCompetencia } from '../../formato';
import type { FolhaAtual } from '../../hooks/useGestao';
import { CartaoContracheque } from '../CartaoContracheque/CartaoContracheque';
import { FechamentoDaFolha } from '../FechamentoDaFolha/FechamentoDaFolha';
import styles from '../../gestao.module.css';

/**
 * Os meses que se pode abrir: do mês que vem até um ano atrás, que é a janela em que se
 * prepara ou corrige uma folha. Um `<select>` e não `<input type="month">`, que o Firefox
 * e o Safari de desktop mostram como texto livre.
 */
function mesesAbriveis() {
  const [ano, mes] = competenciaAtual().split('-').map(Number);
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.UTC(ano, mes - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

/**
 * A folha do mês: escolher a competência, abrir a de um mês novo e os contracheques dela.
 *
 * Abrir de novo um mês já aberto COMPLETA a folha com quem foi contratado depois, e não
 * mexe no que já estava: é o mesmo gesto, sem um segundo botão para a mesma ideia.
 *
 * Fechar (RF28) mora em `FechamentoDaFolha`, logo acima dos contracheques.
 */
export function SecaoFolha({ clinicaId, folha }: { clinicaId: string; folha: FolhaAtual }) {
  const [novo, setNovo] = useState(competenciaAtual);
  const lista = folha.folhas.dados;
  const detalhe = folha.detalhe.dados;

  function abrir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void folha.abrir(novo);
  }

  return (
    <section className={styles.secao} aria-labelledby="titulo-folha">
      <h2 className={styles.tituloComIcone} id="titulo-folha"><Simbolo nome="payments" /> Folha do mês</h2>
      {folha.abertura.erro && <Callout tom="erro" role="alert">{folha.abertura.erro}</Callout>}
      {folha.abertura.sucesso && <Callout tom="sucesso" role="status">{folha.abertura.sucesso}</Callout>}
      {folha.folhas.erro && <Callout tom="erro" role="alert">{folha.folhas.erro} <Button inline variant="ghost" onClick={folha.folhas.recarregar}>Tentar novamente</Button></Callout>}

      <div className={styles.competencia}>
        {!!lista?.length && (
          <SelectField label="Competência" value={folha.folhaId ?? ''} onChange={(e) => folha.escolher(e.target.value)}
            options={lista.map((f) => ({ value: f.id, label: `${nomeDaCompetencia(f.competencia)}${f.fechada ? ' (fechada)' : ''}` }))} />
        )}
        <form className={styles.competencia} onSubmit={abrir} aria-label="Abrir folha">
          <SelectField label="Abrir a folha de" value={novo} onChange={(e) => setNovo(e.target.value)}
            options={mesesAbriveis().map((m) => ({ value: m, label: nomeDaCompetencia(m) }))} />
          <Button inline variant="secondary" type="submit" disabled={folha.abertura.enviando}>Abrir folha</Button>
        </form>
      </div>
      <p className={styles.nota}>
        A competência é o mês trabalhado que a folha paga: a de outubro reúne o salário, os benefícios e os descontos
        de outubro, pagos até o 5º dia útil de novembro. Abrir um mês já aberto inclui quem foi contratado depois.
      </p>

      {lista && lista.length === 0 && <p className={styles.vazio}>Nenhuma folha ainda. Escolha o mês e abra a primeira.</p>}
      {folha.detalhe.erro && <Callout tom="erro" role="alert">{folha.detalhe.erro}</Callout>}
      {folha.detalhe.carregando && <p role="status">Carregando folha…</p>}
      {detalhe && <ContrachequesDaFolha clinicaId={clinicaId} folha={folha} competencia={detalhe.competencia} />}
    </section>
  );
}

type ContrachequesDaFolhaProps = { clinicaId: string; folha: FolhaAtual; competencia: string };

/** A folha escolhida, já carregada: o fechamento (RF28) e um cartão por contracheque. */
function ContrachequesDaFolha({ clinicaId, folha, competencia }: ContrachequesDaFolhaProps) {
  const { contracheques, fechada } = folha;
  return <>
    <FechamentoDaFolha folha={folha} competencia={competencia} />
    {contracheques.length === 0 ? (
      <p className={styles.vazio}>Nenhum contracheque nesta folha.</p>
    ) : (
      <ul className={styles.contracheques} aria-label={`Contracheques de ${nomeDaCompetencia(competencia)}`}>
        {contracheques.map((c) => (
          <CartaoContracheque key={c.id} clinicaId={clinicaId} contracheque={c} fechada={fechada}
            competencia={competencia} aoAtualizar={folha.atualizarContracheque}
            hrefCalculo={`/clinicas/${clinicaId}/gestao/calculo?folha=${folha.folhaId}&pessoa=${c.funcionario.vinculoId}`} />
        ))}
      </ul>
    )}
  </>;
}
