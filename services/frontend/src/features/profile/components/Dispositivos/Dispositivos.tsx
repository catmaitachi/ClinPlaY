import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { descreverDispositivo, ultimoAcesso, type DispositivoConectado } from '../../dispositivos';
import type { Dispositivos as Estado } from '../../hooks/useDispositivos';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import styles from './Dispositivos.module.css';

/**
 * Aparelhos conectados (IDE-14): onde a conta está aberta agora, e o gesto de tirar
 * dali o que não deveria estar.
 *
 * Mora entre Preferências e a Zona de risco: é conferência de uso, como as preferências,
 * mas a ação dela tira acesso, como as da zona. Sem tecla 3D: nada aqui é a ação
 * principal da página. Encerrar é `Pilula` de perigo, e a confirmação troca a pílula, no
 * mesmo lugar, por Cancelar e Encerrar.
 *
 * O aparelho atual vem primeiro (o servidor já ordena) e não tem botão: sair dele é o
 * "Sair da conta" da zona de risco.
 */
export function Dispositivos({ estado }: { estado: Estado }) {
  const { lista, acao } = estado;
  const agora = new Date();
  const outros = lista.dados?.filter((d) => !d.atual).length ?? 0;

  return (
    <SecaoPerfil titulo="Aparelhos conectados" icone={<Simbolo nome="devices" tamanho={1.15} />}>
      {lista.carregando && <p className={styles.estado} aria-live="polite">Procurando aparelhos…</p>}

      {lista.erro && (
        <Callout tom="erro" role="alert">
          {lista.erro}{' '}
          <Button type="button" variant="link" inline onClick={lista.recarregar}>
            Tentar de novo
          </Button>
        </Callout>
      )}

      {lista.dados && (
        <>
          <ul className={styles.lista}>
            {lista.dados.map((d) => (
              <Linha key={d.id} d={d} agora={agora} estado={estado} />
            ))}
          </ul>

          {outros === 0 ? (
            <p className={styles.estado}>Nenhum outro aparelho está usando a sua conta.</p>
          ) : (
            <div className={styles.rodape}>
              <Button type="button" variant="link" inline onClick={estado.abrirTodos}>
                {outros === 1 ? 'Encerrar o outro aparelho' : 'Encerrar todos os outros'}
              </Button>
            </div>
          )}
        </>
      )}

      <p className={styles.anuncio} role="status" aria-live="polite">
        {acao.sucesso}
      </p>

      {acao.erro && !estado.todosAberto && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {acao.erro}
        </Callout>
      )}

      <Dialogo aberto={estado.todosAberto} titulo="Encerrar os outros aparelhos" aoFechar={estado.fecharTodos}>
        <div className={styles.janela}>
          <p className={styles.aviso}>
            Cada um deles perde o acesso na próxima ação e só volta com a senha. Este aparelho continua conectado.
          </p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={estado.fecharTodos} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="perigo"
              size="sm"
              inline
              onClick={() => void estado.encerrarOutros()}
              disabled={acao.enviando}
            >
              {acao.enviando ? 'Encerrando…' : 'Encerrar os outros'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </SecaoPerfil>
  );
}

function Linha({ d, agora, estado }: { d: DispositivoConectado; agora: Date; estado: Estado }) {
  const { nome, icone } = descreverDispositivo(d.dispositivo);
  const confirmando = estado.confirmando === d.id;
  const enviando = confirmando && estado.acao.enviando;

  return (
    <li className={styles.linha} data-atual={d.atual || undefined}>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome={icone} tamanho={1.35} />
      </span>

      <div className={styles.texto}>
        <p className={styles.nome}>
          {nome}
          {d.atual && <Tag className={styles.selo}>Este aparelho</Tag>}
        </p>
        <p className={styles.meta}>
          {d.atual ? 'Em uso agora' : `Último acesso ${ultimoAcesso(d.ultimoAcesso, agora)}`}
          {d.ip && <span className={styles.ip}>IP {d.ip}</span>}
        </p>
      </div>

      {!d.atual && (
        <div className={styles.acoes}>
          {confirmando ? (
            <>
              <Button type="button" variant="link" inline onClick={estado.cancelar} disabled={enviando}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="perigo"
                size="sm"
                inline
                onClick={() => void estado.encerrar(d.id)}
                disabled={enviando}
                aria-label={`Encerrar ${nome}`}
              >
                {enviando ? 'Encerrando…' : 'Encerrar'}
              </Button>
            </>
          ) : (
            <Pilula icone="logout" tom="perigo" onClick={() => estado.pedirConfirmacao(d.id)} aria-label={`Encerrar ${nome}`}>
              Encerrar
            </Pilula>
          )}
        </div>
      )}
    </li>
  );
}
