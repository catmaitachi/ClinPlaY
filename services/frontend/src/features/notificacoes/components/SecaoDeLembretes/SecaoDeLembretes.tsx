import { useId, useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Interruptor } from '../../../../components/ui/Interruptor/Interruptor';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import campo from '../../../../components/ui/fieldStyles.module.css';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { SecaoPerfil } from '../../../profile/components/SecaoPerfil/SecaoPerfil';
import { CAMINHO_LEMBRETES, salvarLembretes } from '../../api';
import { fusoDoAparelho, horarioLocalParaServidor } from '../../horario';
import type { Lembretes, PedidoDeLembretes } from '../../types';
import styles from './SecaoDeLembretes.module.css';

function mensagemDeErro(erro: unknown) {
  if (erro instanceof ApiError) return erro.campos ? Object.values(erro.campos)[0] : erro.message;
  return 'Não foi possível salvar agora. Tente de novo em instantes.';
}

/**
 * Os lembretes de exercício do paciente (RF06; NOT-03), no perfil: a chave geral com o
 * horário, e uma chave por clínica. Como as outras preferências, vale no toque, sem
 * "Salvar"; se o servidor recusar, a chave volta. O horário grava ao sair do campo, para
 * não enviar a cada dígito.
 *
 * Duas camadas, como na spec (NOT-P2): com a geral desligada nada sai, e as chaves das
 * clínicas ficam travadas, guardando a escolha para quando ela voltar. O padrão é tudo
 * desligado (NOT-P1).
 *
 * O envio pelo navegador (o push, NOT-01) ainda não existe, e a seção diz isso em vez de
 * pedir uma permissão de notificação que não serviria para nada (NOT-A09).
 */
export function SecaoDeLembretes() {
  const consulta = useConsulta<Lembretes>(CAMINHO_LEMBRETES, mensagemDeErro);
  const [local, setLocal] = useState<Lembretes | null>(null);
  const [horario, setHorario] = useState<string | null>(null);
  const acao = useAcao(mensagemDeErro);
  const idHorario = useId();
  const atual = local ?? consulta.dados;

  async function salvar(pedido: PedidoDeLembretes, otimista: Lembretes) {
    const antes = atual;
    setLocal(otimista);
    const fuso = fusoDoAparelho();
    const r = await acao.executar(() => salvarLembretes(fuso ? { ...pedido, fuso } : pedido), '');
    setLocal(r.ok ? r.valor : (antes ?? null));
  }

  function confirmarHorario() {
    if (!atual || horario === null) return;
    const normalizado = horarioLocalParaServidor(horario);
    setHorario(null);
    if (normalizado && normalizado !== atual.horario) void salvar({ horario: normalizado }, { ...atual, horario: normalizado });
  }

  return (
    <SecaoPerfil titulo="Lembretes" icone={<Simbolo nome="notifications" tamanho={1.1} />}>
      {consulta.erro && !atual && <Callout tom="erro">{consulta.erro}</Callout>}
      {!atual && !consulta.erro && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os lembretes" />}
      {atual && (
        <div className={styles.blocos}>
          <Interruptor
            ligado={atual.ligados}
            aoAlternar={() => void salvar({ ligados: !atual.ligados }, { ...atual, ligados: !atual.ligados })}
            disabled={acao.enviando}
            className={styles.chave}
          >
            <span className={styles.texto}>
              <span className={styles.nome}>Lembrete dos exercícios</span>
              <span className={styles.detalhe}>Um aviso por dia, só quando houver exercício liberado e ainda não feito.</span>
            </span>
          </Interruptor>

          <div className={`${campo.field} ${styles.horario}`}>
            <label htmlFor={idHorario} className={campo.label}>
              Horário do lembrete
            </label>
            <input
              id={idHorario}
              type="time"
              className={campo.input}
              value={horario ?? atual.horario}
              onChange={(e) => setHorario(e.target.value)}
              onBlur={confirmarHorario}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmarHorario();
              }}
              disabled={acao.enviando}
            />
          </div>

          <fieldset className={styles.grupo}>
            <legend className={styles.rotulo}>Por clínica</legend>
            {atual.clinicas.length === 0 ? (
              <p className={styles.nota}>Você ainda não é paciente de nenhuma clínica.</p>
            ) : (
              <>
                <p className={styles.nota}>
                  {atual.ligados
                    ? 'Os exercícios das clínicas ligadas entram no lembrete do dia.'
                    : 'Com o lembrete desligado, nenhuma clínica avisa. A escolha de cada uma fica guardada.'}
                </p>
                <ul className={styles.lista}>
                  {atual.clinicas.map((c) => (
                    <li key={c.clinicaId}>
                      <Interruptor
                        ligado={c.ligados}
                        disabled={!atual.ligados || acao.enviando}
                        className={styles.chave}
                        aoAlternar={() =>
                          void salvar(
                            { clinicas: [{ clinicaId: c.clinicaId, ligados: !c.ligados }] },
                            { ...atual, clinicas: atual.clinicas.map((x) => (x.clinicaId === c.clinicaId ? { ...x, ligados: !x.ligados } : x)) },
                          )
                        }
                      >
                        <span className={styles.texto}>
                          <span className={styles.nome}>{c.nome}</span>
                        </span>
                      </Interruptor>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </fieldset>

          {acao.erro && (
            <Callout tom="erro" role="alert">
              {acao.erro}
            </Callout>
          )}
          <Callout tom="info">
            O envio pelo navegador ainda não está ligado nesta versão. Suas escolhas ficam guardadas e passam a valer quando ele chegar.
          </Callout>
        </div>
      )}
    </SecaoPerfil>
  );
}
