import { useState, type FormEvent } from 'react';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { criarConvite, revogarConvite } from '../../api';
import { useClinicaAcao, useClinicaConsulta } from '../../hooks/useClinica';
import type { Convite, TipoVinculo } from '../../types';
import styles from '../../clinica.module.css';

const dataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const ESTADO = { VALIDO: 'Válido', EXPIRADO: 'Expirado', ESGOTADO: 'Esgotado', REVOGADO: 'Revogado' } as const;
const VALIDADES = [{ value: '1', label: '1 dia' }, { value: '7', label: '7 dias' }, { value: '30', label: '30 dias' }, { value: '', label: 'Não expira' }];
const USOS = [{ value: '1', label: '1 uso' }, { value: '5', label: '5 usos' }, { value: '25', label: '25 usos' }, { value: '', label: 'Sem limite' }];

const linkDe = (codigo: string) => `${window.location.origin}/convite/${codigo}`;

/**
 * Links de convite, no modelo do Discord. Não existe e-mail enviado pelo servidor (o
 * Spring só manda os e-mails do próprio Supabase Auth); "Enviar por e-mail" abre o
 * cliente de e-mail de quem convida, com o link no texto, e é a pessoa quem envia.
 */
export function SecaoConvites({ clinicaId, clinicaNome, tipos }: { clinicaId: string; clinicaNome: string; tipos: TipoVinculo[] }) {
  const lista = useClinicaConsulta<Convite[]>(`/api/clinicas/${clinicaId}/convites`);
  const acao = useClinicaAcao();
  const [tipo, setTipo] = useState<TipoVinculo>(tipos[0]);

  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const numero = (campo: string) => (d.get(campo) ? Number(d.get(campo)) : null);
    const r = await acao.executar(() => criarConvite(clinicaId, { tipo, validadeDias: numero('validade'), usosMaximos: numero('usos') }),
      'Convite criado. Copie o link ou envie por e-mail.');
    if (r.ok) lista.recarregar();
  }

  async function copiar(codigo: string) {
    try { await navigator.clipboard.writeText(linkDe(codigo)); acao.avisar('Link copiado.'); }
    catch { acao.avisar(`Copie o link: ${linkDe(codigo)}`); }
  }

  async function revogar(id: string) {
    if ((await acao.executar(() => revogarConvite(clinicaId, id), 'Convite revogado. O link deixou de funcionar.')).ok) lista.recarregar();
  }

  const email = (c: Convite) => `mailto:?subject=${encodeURIComponent(`Convite para ${clinicaNome} no ClinPlaY`)}&body=${encodeURIComponent(
    `Olá! Você foi convidado para ${c.tipo === 'PACIENTE' ? 'ser atendido na' : 'fazer parte da equipe da'} ${clinicaNome} no ClinPlaY.\n\nAbra o link para aceitar:\n${linkDe(c.codigo)}`)}`;

  return (
    <section className={styles.secao} aria-labelledby="titulo-convites">
      <h2 className={styles.secaoTitulo} id="titulo-convites">Convites</h2>
      <p className={styles.nota}>Quem abrir o link e aceitar entra na clínica sem precisar de aprovação. Se o link vazar, revogue.</p>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      <form className={styles.barra} onSubmit={(e) => void criar(e)}>
        {tipos.length > 1 && <Segmentado legenda="Convidar" valor={tipo} onMudar={setTipo}
          opcoes={[{ value: 'PACIENTE', label: 'Pacientes' }, { value: 'PROFISSIONAL', label: 'Equipe' }]} />}
        <div className={styles.busca}><SelectField label="Validade" name="validade" defaultValue="7" options={VALIDADES} /></div>
        <div className={styles.busca}><SelectField label="Usos" name="usos" defaultValue="" options={USOS} /></div>
        <Button type="submit" inline disabled={acao.enviando}>Gerar link {tipos.length === 1 && (tipo === 'PACIENTE' ? 'para pacientes' : 'para a equipe')}</Button>
      </form>
      {lista.erro && <p className={styles.nota} role="alert">{lista.erro}</p>}
      {lista.dados && lista.dados.length > 0 && (
        <ul className={styles.lista}>
          {lista.dados.map((c) => (
            <li key={c.id} className={styles.prescricao}>
              <div className={styles.cabecalho}>
                <span>
                  <span className={styles.nome}>{c.tipo === 'PACIENTE' ? 'Pacientes' : 'Equipe'} · {ESTADO[c.estado]}</span>
                  <span className={styles.email}>
                    <span className={styles.codigo}>{linkDe(c.codigo)}</span><br />
                    {c.usos}{c.usosMaximos !== null ? ` de ${c.usosMaximos}` : ''} {c.usos === 1 ? 'uso' : 'usos'}
                    {c.expiraEm ? ` · expira ${dataHora.format(new Date(c.expiraEm))}` : ' · não expira'}
                    {c.criadoPor && ` · criado por ${c.criadoPor}`}
                  </span>
                </span>
                {c.estado === 'VALIDO' && (
                  <div className={styles.acoes}>
                    <Button inline size="sm" variant="secondary" onClick={() => void copiar(c.codigo)}>Copiar link</Button>
                    <ButtonLink inline size="sm" variant="secondary" href={email(c)}>Enviar por e-mail</ButtonLink>
                    <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando} onClick={() => void revogar(c.id)}>Revogar</Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
