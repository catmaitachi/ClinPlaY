import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { aceitarConvite } from '../../api';
import { esquecerConvite } from '../../convitePendente';
import { useClinicaAcao, useClinicaConsulta } from '../../hooks/useClinica';
import type { ConvitePublico } from '../../types';
import styles from '../../clinica.module.css';

/**
 * O link de convite aberto (`/convite/:codigo`). Mostra só o necessário para decidir
 * (nome, cidade e especialidade da clínica, e para quem é o convite) e pede o aceite
 * explícito: abrir um link não pode, sozinho, pôr ninguém numa clínica.
 */
export function ConvitePage() {
  const { codigo = '' } = useParams();
  const navigate = useNavigate();
  const consulta = useClinicaConsulta<ConvitePublico>(`/api/convites/${encodeURIComponent(codigo)}`);
  const acao = useClinicaAcao();

  /* Chegou aqui com a conta pronta: o convite pendente está entregue, e o dashboard não
     deve trazer a pessoa de volta. */
  useEffect(() => { esquecerConvite(); }, []);

  async function aceitar() {
    const r = await acao.executar(() => aceitarConvite(codigo), '');
    if (r.ok) navigate(`/clinicas/${r.valor.clinica.id}`, { replace: true });
  }

  const c = consulta.dados;
  const paraQuem = c?.tipo === 'PACIENTE' ? 'ser atendido' : 'fazer parte da equipe';

  return (
    <div className={styles.pilha}>
      <h1 className={styles.titulo}>Convite para uma clínica</h1>
      {consulta.carregando && <p role="status">Abrindo convite…</p>}
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro}</Callout>}
      {c && (
        <section className={styles.secao} aria-labelledby="titulo-convite">
          <h2 className={styles.cartaoTitulo} id="titulo-convite">{c.clinicaNome}</h2>
          <p className={styles.meta}>{c.cidade}/{c.uf} · {c.especialidade}</p>
          <p>Você foi convidado para {paraQuem} nesta clínica.</p>
          {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
          {c.jaVinculado ? (
            <Callout tom="info">Você já faz parte desta clínica.</Callout>
          ) : c.estado !== 'VALIDO' ? (
            <Callout tom="aviso">Este convite {c.estado === 'EXPIRADO' ? 'expirou' : c.estado === 'ESGOTADO' ? 'atingiu o limite de usos' : 'foi revogado'}. Peça um novo link a quem convidou.</Callout>
          ) : !c.tipoCompativel ? (
            <Callout tom="aviso">Este convite é para {c.tipo === 'PACIENTE' ? 'pacientes' : 'fisioterapeutas'}, e sua conta é de outro tipo.</Callout>
          ) : (
            <p className={styles.nota}>Ao aceitar, a equipe da clínica passa a ver seu nome e e-mail{c.tipo === 'PACIENTE' ? ' e pode montar tratamentos para você' : ''}.</p>
          )}
          <div className={styles.acoes}>
            {c.estado === 'VALIDO' && c.tipoCompativel && !c.jaVinculado && (
              <Button inline disabled={acao.enviando} onClick={() => void aceitar()}>{acao.enviando ? 'Entrando…' : 'Aceitar convite'}</Button>
            )}
            <ButtonLink inline variant="secondary" to="/clinicas">{c.jaVinculado ? 'Ver minhas clínicas' : 'Agora não'}</ButtonLink>
          </div>
        </section>
      )}
      {consulta.erro && <ButtonLink inline variant="secondary" to="/clinicas">Ver minhas clínicas</ButtonLink>}
    </div>
  );
}
