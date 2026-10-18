import { useNavigate } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { criarClinica } from '../../api';
import { FormularioDaClinica } from '../../components/FormularioDaClinica/FormularioDaClinica';
import styles from '../formularios.module.css';

/** Criar a própria clínica (CLI-01, CLI-04): quem cria vira o responsável, e ela nasce privada. */
export function NovaClinicaPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Criar uma clínica</h1>
        <p className={styles.resumo}>Você vira o responsável. A clínica começa a receber pacientes quando tiver um plano.</p>
      </header>
      <FormularioDaClinica
        inicial={{ nome: '', cnpj: '', tag: '', uf: '', cidade: '', especialidade: '', publica: false }}
        comVisibilidade={false}
        tagSegueONome
        rotuloEnviar="Criar clínica"
        enviar={criarClinica}
        aoConcluir={(criada) => navigate(`/clinicas/${criada.id}/tratamentos`, { replace: true })}
        cancelar={
          <ButtonLink to="/dashboard" variant="link" inline>
            Cancelar
          </ButtonLink>
        }
      />
    </div>
  );
}
