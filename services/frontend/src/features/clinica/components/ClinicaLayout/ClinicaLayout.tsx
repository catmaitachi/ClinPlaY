import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { temGestao } from '../../gestao/constants';
import { podeCom, useClinicaConsulta, type ClinicaAtual } from '../../hooks/useClinica';
import type { MinhaClinica } from '../../types';
import { AREAS_PACIENTE } from '../../constants';
import styles from './ClinicaLayout.module.css';

/**
 * As áreas da clínica, para quem é da equipe. O paciente tem as dele (`AREAS_PACIENTE`).
 * "Gestão" só aparece para quem administra alguma coisa ali (`temGestao`): para quem só
 * atende, ela seria uma porta para uma página que diria "nada aqui é seu".
 */
const AREAS = [
  { sub: '', rotulo: 'Painel' },
  { sub: '/pacientes', rotulo: 'Pacientes' },
  { sub: '/equipe', rotulo: 'Equipe' },
  { sub: '/tratamentos', rotulo: 'Tratamentos' },
  { sub: '/exercicios', rotulo: 'Exercícios' },
] as const;
const GESTAO = { sub: '/gestao', rotulo: 'Gestão' } as const;

/**
 * Uma clínica aberta. Lê `/api/clinicas` UMA vez e entrega às páginas filhas, pelo
 * contexto do `Outlet`, a clínica, o vínculo e as permissões (`useClinicaAtual`).
 *
 * A clínica vem da URL, nunca de um estado guardado: o endereço é compartilhável e
 * sobrevive ao recarregar. Se o id não está entre as clínicas da pessoa, a tela diz isso
 * em vez de tentar carregar as páginas, que responderiam 404 uma por uma.
 */
export function ClinicaLayout() {
  const { clinicaId = '' } = useParams();
  const navigate = useNavigate();
  const consulta = useClinicaConsulta<MinhaClinica[]>('/api/clinicas');

  if (consulta.erro) {
    return <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>;
  }
  if (!consulta.dados) return <p role="status">Carregando clínica…</p>;

  const minha = consulta.dados.find((m) => m.clinica.id === clinicaId);
  if (!minha) {
    return <div className={styles.pilha}>
      <Callout tom="aviso" role="alert">Esta clínica não está entre as suas. O vínculo pode ter sido encerrado.</Callout>
      <ButtonLink to="/clinicas" inline variant="secondary">Ver minhas clínicas</ButtonLink>
    </div>;
  }

  const contexto: ClinicaAtual = { minha, pode: (p) => podeCom(minha, p), recarregar: consulta.recarregar };
  const equipe = minha.vinculo === 'PROFISSIONAL';
  const base = `/clinicas/${minha.clinica.id}`;

  return (
    <div className={styles.pilha}>
      <header className={styles.intro}>
        <p className={styles.trilha}><Link to="/clinicas">Minhas clínicas</Link></p>
        <h1>{minha.clinica.nome}</h1>
        <p>
          @{minha.clinica.tag} · {minha.clinica.cidade}/{minha.clinica.uf} ·{' '}
          {equipe ? (minha.permissoes?.dono ? 'Você é dono' : 'Você é da equipe') : 'Você é paciente'}
        </p>
        {consulta.dados.length > 1 && (
          <div className={styles.troca}>
            <SelectField
              label="Trocar de clínica"
              value={minha.clinica.id}
              onChange={(e) => navigate(`/clinicas/${e.target.value}`)}
              options={consulta.dados.map((m) => ({ value: m.clinica.id, label: m.clinica.nome }))}
            />
          </div>
        )}
      </header>
      {equipe && (
        <nav className={styles.navegacao} aria-label="Áreas da clínica">
          {(temGestao(minha) ? [...AREAS, GESTAO] : AREAS).map((a) => (
            <NavLink key={a.sub} to={`${base}${a.sub}`} end={a.sub === ''}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.selecionado : ''}`}>
              {a.rotulo}
            </NavLink>
          ))}
        </nav>
      )}
      {!equipe && (
        <nav className={styles.navegacao} aria-label="Áreas da clínica">
          {AREAS_PACIENTE.map((a) => (
            <NavLink key={a.sub} to={`${base}${a.sub}`} end={a.sub === ''}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.selecionado : ''}`}>
              {a.rotulo}
            </NavLink>
          ))}
        </nav>
      )}
      <Outlet context={contexto} />
    </div>
  );
}
