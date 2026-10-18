import { useEffect } from 'react';
import { Abertura } from './abertura/Abertura';
import estilos from './Landing.module.css';
import { Navegacao } from './Navegacao';
import { PENDENCIAS } from './pendencias';

export default function Landing() {
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.info('Landing: o que ainda é provisório (features/landing/pendencias.ts)');
      console.table(PENDENCIAS);
    }
  }, []);

  return (
    <div className={estilos.landing}>
      <a className={estilos.pular} href="#conteudo">
        Pular para o conteúdo
      </a>
      <Navegacao />
      <main id="conteudo">
        <Abertura />
      </main>
    </div>
  );
}
