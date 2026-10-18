import { Callout } from '../../../../components/ui/Callout/Callout';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { CAMINHO_MINHAS_CLINICAS, mensagemDeErro } from '../../api';
import { AlternarModoSeguro } from '../../components/AlternarModoSeguro/AlternarModoSeguro';
import { CartaoDeClinica } from '../../components/CartaoDeClinica/CartaoDeClinica';
import type { MinhaClinica } from '../../types';
import styles from './InicioProfissionalPage.module.css';

/**
 * O início do profissional: as clínicas em que ele atua, o cargo em cada uma
 * (dono, permissões ou nenhuma) e o que pede atenção em cada uma. Um profissional
 * pode ter várias clínicas com cargos diferentes (CLI-02, permissões em
 * spec/modulos/clinicas.md).
 */
export function InicioProfissionalPage() {
  const { usuario } = useAuth();
  const clinicas = useConsulta<MinhaClinica[]>(CAMINHO_MINHAS_CLINICAS, mensagemDeErro);
  const dados = useUltimoValor(clinicas.dados);
  const primeiroNome = usuario?.nome.split(' ')[0] ?? '';

  return (
    <main className={styles.pagina}>
      <header className={styles.cabeca}>
        <div>
          <h1 className={styles.titulo}>Olá, {primeiroNome}</h1>
          {dados && (
            <p className={styles.subtitulo}>
              {dados.length === 1 ? 'Você atua em 1 clínica.' : `Você atua em ${dados.length} clínicas.`}
            </p>
          )}
        </div>
        <AlternarModoSeguro aoMudar={clinicas.recarregar} />
      </header>

      {clinicas.carregando && !dados && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {clinicas.erro && <Callout tom="erro">{clinicas.erro}</Callout>}

      {dados && (
        <ul className={styles.lista}>
          {dados.map((c) => (
            <li key={c.id}>
              <CartaoDeClinica clinica={c} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
