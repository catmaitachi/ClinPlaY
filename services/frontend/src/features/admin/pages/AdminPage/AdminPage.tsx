import { AreasAdmin } from '../../components/AreasAdmin/AreasAdmin';
import { SecaoConselhos } from '../../components/SecaoConselhos/SecaoConselhos';
import { useConselhosAdmin } from '../../hooks/useConselhosAdmin';
import styles from './AdminPage.module.css';

/** O AdminLayout confirma o papel antes de montar qualquer consulta administrativa. */
export function AdminPage() {
  const admin = useConselhosAdmin();
  return <div className={styles.conteudo}>
    <section aria-label="Áreas da administração">
      <AreasAdmin numeros={admin.carregando ? {} : { conselhos: {
        valor: String(admin.total), rotulo: admin.total === 1 ? 'cadastrado' : 'cadastrados',
      } }} />
    </section>
    <SecaoConselhos admin={admin} />
  </div>;
}
