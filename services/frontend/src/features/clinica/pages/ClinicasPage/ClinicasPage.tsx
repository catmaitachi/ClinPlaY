import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAuth } from '../../../auth/useAuth';
import { cancelarSolicitacao, criarClinica, solicitarVinculo } from '../../api';
import { FormularioClinica } from '../../components/FormularioClinica/FormularioClinica';
import { useClinicaAcao, useClinicaConsulta } from '../../hooks/useClinica';
import type { ClinicaRequest, MinhaClinica, SituacaoSolicitacao, Solicitacao } from '../../types';
import styles from '../../clinica.module.css';

const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const SITUACAO: Record<SituacaoSolicitacao, string> = { PENDENTE: 'Aguardando resposta', APROVADA: 'Aprovado', RECUSADA: 'Recusado', ARQUIVADA: 'Cancelado' };

/**
 * A porta da área clínica: as clínicas da pessoa, e os dois jeitos de chegar a uma nova
 * (criar, para fisioterapeuta, e pedir vínculo pela tag, para os dois papéis). O
 * terceiro jeito, o link de convite, chega por fora desta tela (`/convite/:codigo`).
 */
export function ClinicasPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const clinicas = useClinicaConsulta<MinhaClinica[]>('/api/clinicas');
  const pedidos = useClinicaConsulta<Solicitacao[]>('/api/vinculos/solicitacoes');
  const acao = useClinicaAcao();
  const [criando, setCriando] = useState(false);
  const fisio = usuario?.papel === 'FISIOTERAPEUTA';

  async function criar(dados: ClinicaRequest) {
    const r = await acao.executar(() => criarClinica(dados), 'Clínica criada.');
    if (r.ok) navigate(`/clinicas/${r.valor.clinica.id}`);
  }

  async function pedir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const r = await acao.executar(() => solicitarVinculo(String(d.get('tag') ?? ''), String(d.get('mensagem') ?? '') || null),
      'Pedido enviado. A clínica vai responder por aqui.');
    if (r.ok) { form.reset(); pedidos.recarregar(); }
  }

  async function cancelar(id: string) {
    if ((await acao.executar(() => cancelarSolicitacao(id), 'Pedido cancelado.')).ok) pedidos.recarregar();
  }

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h1 className={styles.titulo}>Minhas clínicas</h1>
          <p className={styles.nota}>{fisio ? 'Onde você atende, gerencia sua equipe e monta os tratamentos.' : 'As clínicas onde você é atendido.'}</p>
        </div>
        {fisio && <Button inline variant={criando ? 'secondary' : 'primary'} onClick={() => { setCriando(!criando); acao.limpar(); }}>
          {criando ? 'Fechar' : 'Criar clínica'}</Button>}
      </header>

      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}

      {criando && (
        <section className={styles.painel} aria-label="Nova clínica">
          <div className={styles.cabecalho}><h2 className={styles.titulo}>Nova clínica</h2></div>
          <p className={styles.nota}>Você será o dono, com todas as permissões. Depois, convide sua equipe e seus pacientes.</p>
          <FormularioClinica enviando={acao.enviando} onSalvar={(d) => void criar(d)} />
        </section>
      )}

      {clinicas.erro && <Callout tom="erro" role="alert">{clinicas.erro} <Button inline variant="ghost" onClick={clinicas.recarregar}>Tentar novamente</Button></Callout>}
      {clinicas.carregando && <p role="status">Carregando clínicas…</p>}
      {clinicas.dados && (clinicas.dados.length ? (
        <ul className={styles.cartoes}>
          {clinicas.dados.map((m) => (
            <li key={m.clinica.id}>
              <Link to={`/clinicas/${m.clinica.id}`} className={styles.cartao}>
                <h2 className={styles.cartaoTitulo}>{m.clinica.nome}</h2>
                <p className={styles.meta}>@{m.clinica.tag} · {m.clinica.cidade}/{m.clinica.uf}</p>
                <ul className={styles.etiquetas}>
                  <li className={m.permissoes?.dono ? styles.etiquetaForte : styles.etiqueta}>
                    {m.vinculo === 'PACIENTE' ? 'Paciente' : m.permissoes?.dono ? 'Dono' : 'Equipe'}
                  </li>
                  <li className={styles.etiqueta}>{m.clinica.especialidade}</li>
                </ul>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className={styles.vazio}>{fisio ? 'Você ainda não faz parte de nenhuma clínica. Crie a sua ou peça para entrar numa.' : 'Você ainda não faz parte de nenhuma clínica. Peça para entrar usando a tag que a clínica passou, ou abra o link de convite.'}</p>)}

      <section className={styles.secao} aria-labelledby="titulo-entrar">
        <h2 className={styles.secaoTitulo} id="titulo-entrar">Entrar numa clínica</h2>
        <p className={styles.nota}>Peça vínculo informando a tag da clínica (como <span className={styles.codigo}>@clinica-sul</span>). Quem administra a clínica aprova o pedido.</p>
        <form className={styles.barra} onSubmit={(e) => void pedir(e)}>
          <div className={styles.busca}><TextField label="Tag da clínica" name="tag" required maxLength={41} autoComplete="off" placeholder="@clinica-sul" /></div>
          <div className={styles.busca}><TextField label="Mensagem" hint="opcional" name="mensagem" maxLength={500} placeholder={fisio ? 'Ex: sou fisioterapeuta ortopédico' : 'Ex: fui indicado pela Dra. Ana'} /></div>
          <Button type="submit" inline variant="secondary" disabled={acao.enviando}>Pedir vínculo</Button>
        </form>
        {pedidos.dados && pedidos.dados.length > 0 && (
          <ul className={styles.eventos} aria-label="Meus pedidos">
            {pedidos.dados.map((p) => (
              <li key={p.id}>
                <span><strong>{p.clinica.nome}</strong> · {SITUACAO[p.situacao]}{p.resposta && `: "${p.resposta}"`}</span>
                <span className={styles.acoes}>
                  <time dateTime={p.solicitadoEm}>Pedido em {data.format(new Date(p.solicitadoEm))}</time>
                  {p.situacao === 'PENDENTE' && <Button inline size="sm" variant="ghost" disabled={acao.enviando} onClick={() => void cancelar(p.id)}>Cancelar pedido</Button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
