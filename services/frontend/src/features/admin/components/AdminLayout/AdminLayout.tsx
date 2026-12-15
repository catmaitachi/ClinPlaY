import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import { MenuUsuario } from '../../../../components/layout/CabecalhoApp/MenuUsuario';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { SeloDaDemo } from '../../../auth/components/SessaoDeDemonstracao/SeloDaDemo';
import { useAuth } from '../../../auth/useAuth';
import abas from '../../../clinicas/components/AbasDoCelular/AbasDoCelular.module.css';
import cabeca from '../../../clinicas/components/CabecaDoPainel/CabecaDoPainel.module.css';
import menu from '../../../clinicas/components/MenuDaClinica/MenuDaClinica.module.css';
import painel from '../../../clinicas/layouts/PainelProfissional/PainelProfissional.module.css';
import { NAVEGACAO_ADMIN } from '../../constants';

/* A mesma chave do painel do profissional: recolher o menu é uma preferência da pessoa, não da tela. */
const CHAVE_RECOLHIDO = 'clinplay:menu-recolhido';

function lerRecolhido() {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDO) === '1';
  } catch {
    return false;
  }
}

/**
 * A casca da administração, no desenho do painel do profissional (pedido do Lucas,
 * 21/10/2026): o cabeçalho com a marca e o retrato, o menu lateral com as áreas e o
 * conteúdo no meio; abaixo de 60rem, as áreas viram abas embaixo. Sem trilho ao vivo,
 * que é do trabalho clínico. Os estilos SÃO os do painel (`PainelProfissional`,
 * `CabecaDoPainel`, `MenuDaClinica`, `AbasDoCelular`), importados e não copiados: o
 * que mudar lá muda aqui, e as duas telas não se desencontram.
 *
 * A guarda de papel é conveniência; quem protege os dados é o `SecurityConfig`, que
 * exige `ROLE_ADMINISTRADOR` em todo `/api/admin/**`.
 */
export function AdminLayout() {
  const { usuario, sair } = useAuth();
  const [recolhido, setRecolhido] = useState(lerRecolhido);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${menu.item}`);
  if (!usuario) return null;
  if (usuario.papel !== 'ADMINISTRADOR') return <Navigate to="/dashboard" replace />;

  function alternar() {
    setRecolhido((v) => {
      try {
        localStorage.setItem(CHAVE_RECOLHIDO, v ? '0' : '1');
      } catch {
        /* sem armazenamento, a escolha vale até recarregar */
      }
      return !v;
    });
  }

  return (
    <div className={painel.painel} data-painel data-recolhido={recolhido || undefined} data-trilho-recolhido>
      <a href="#conteudo-admin" className="skip-link">
        Pular para o conteúdo
      </a>

      <header className={painel.cabeca}>
        <div className={cabeca.inicio}>
          <Link to="/admin" className={cabeca.marca} aria-label="ClinPlaY, visão geral da administração">
            <LogoHorizontal height={32} />
          </Link>
          <SeloDaDemo />
        </div>
        <div className={cabeca.acoes}>
          <MenuUsuario nome={usuario.nome} papel="Administrador" avatar={usuario.avatar} onSair={() => void sair()} />
        </div>
      </header>

      <nav className={painel.menu} aria-label="Administração">
        <div className={menu.menu}>
          <ul ref={realce.ref} className={`${menu.itens} ${realce.classe}`}>
            {NAVEGACAO_ADMIN.map((p) => (
              <li key={p.to}>
                <NavLink to={p.to} end className={menu.item} title={recolhido ? p.rotulo : undefined}>
                  {({ isActive }) => (
                    <>
                      <Simbolo nome={p.icone} cheio={isActive} tamanho={1.2} className={menu.icone} />
                      <span className={menu.rotulo}>{p.rotulo}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className={menu.pe}>
            <button type="button" className={menu.recolher} onClick={alternar} aria-pressed={recolhido}>
              <Simbolo nome={recolhido ? 'left_panel_open' : 'left_panel_close'} tamanho={1.2} />
              <span className={menu.rotulo}>Recolher menu</span>
            </button>
          </div>
        </div>
      </nav>

      <main id="conteudo-admin" className={painel.conteudo}>
        <Outlet />
      </main>

      {/* No celular, as seis áreas embaixo, ao alcance do polegar: sem "Mais", porque cabem com o nome curto. */}
      <nav className={abas.abas} style={{ gridTemplateColumns: `repeat(${NAVEGACAO_ADMIN.length}, minmax(0, 1fr))` }} aria-label="Administração">
        {NAVEGACAO_ADMIN.map((p) => (
          <NavLink key={p.to} to={p.to} end className={abas.aba} aria-label={p.curto ? p.rotulo : undefined}>
            {({ isActive }) => (
              <>
                <span className={abas.icone}>
                  <Simbolo nome={p.icone} cheio={isActive} tamanho={1.4} />
                </span>
                {p.curto ?? p.rotulo}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
