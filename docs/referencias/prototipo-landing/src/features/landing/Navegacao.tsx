import { LogoHorizontal } from '../../components/ui/Logo/LogoHorizontal';
import { Vidro } from '../../components/ui/Vidro/Vidro';
import botoes from './botoes.module.css';
import estilos from './Navegacao.module.css';
import { DESTINO_CRIAR_CONTA } from './pendencias';

/* Por ora só a marca e a ação. Os links de seção e o Entrar chegam com os
   trechos e com o cadastro (pendência "trechos-2-a-8"). */
export function Navegacao() {
  return (
    <header className={estilos.navegacao}>
      <Vidro raio={34}>
        <div className={estilos.barra}>
          <a className={estilos.marca} href="/" aria-label="ClinPlaY, início">
            <LogoHorizontal altura={36} />
          </a>
          <a className={botoes.discreto} href={DESTINO_CRIAR_CONTA}>
            Criar conta
          </a>
        </div>
      </Vidro>
    </header>
  );
}
