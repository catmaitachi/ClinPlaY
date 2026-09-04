import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogoutIcon, UserIcon } from '../../ui/icons';
import styles from './CabecalhoApp.module.css';

type MenuUsuarioProps = {
  nome: string;
  /** Papel como a pessoa o lê ("Administrador"), não como a API o escreve. */
  papel: string;
  avatar?: string;
  onSair: () => void;
};

/**
 * Iniciais para quando não há foto.
 *
 * Primeira e ÚLTIMA palavra, e não as duas primeiras: "Maria de Souza" vira MS e
 * não MD. Preposição não identifica ninguém, e num círculo de 40px só cabem duas
 * letras — as duas precisam ser as que a pessoa reconhece.
 */
function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

/**
 * O avatar do usuário e o menu que ele abre.
 *
 * ---- É uma DIVULGAÇÃO, não um `role="menu"` ----
 *
 * O conteúdo é um link e um botão, dois controles que já sabem o que são. Um
 * `role="menu"` exigiria navegação por setas, `role="menuitem"` em cada peça e
 * gerência de foco por índice — obrigações que o padrão impõe e que, mal cumpridas,
 * deixam a experiência PIOR que a de um botão que abre um bloco com links dentro.
 * Semântica antes de ARIA: `aria-expanded` no gatilho e conteúdo comum.
 *
 * ---- Fecha por três caminhos, e todos são necessários ----
 *
 * Esc (e o foco VOLTA para o avatar, senão o teclado é despejado no começo da
 * página), clique fora, e a escolha de um item. Faltando o clique fora, o menu
 * fica aberto atrás do conteúdo que a pessoa foi clicar; faltando o Esc, quem
 * navega por teclado não tem como desistir.
 *
 * O clique fora escuta `pointerdown`, e não `click`: em `click` o menu ainda está
 * aberto quando o alvo de baixo recebe o evento, e um clique num link do conteúdo
 * navegava com o menu aberto por cima.
 */
export function MenuUsuario({ nome, papel, avatar, onSair }: MenuUsuarioProps) {
  const [aberto, setAberto] = useState(false);
  const idPainel = useId();
  const areaRef = useRef<HTMLDivElement>(null);
  const gatilhoRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAberto(false);
      gatilhoRef.current?.focus();
    };

    const aoApontar = (e: PointerEvent) => {
      if (!areaRef.current?.contains(e.target as Node)) setAberto(false);
    };

    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoApontar);

    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoApontar);
    };
  }, [aberto]);

  return (
    <div className={styles.area} ref={areaRef}>
      <button
        type="button"
        ref={gatilhoRef}
        className={styles.avatar}
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto((v) => !v)}
      >
        {avatar ? (
          <img src={avatar} alt="" className={styles.foto} />
        ) : (
          <span aria-hidden="true">{iniciais(nome)}</span>
        )}

        {/* O nome acessível do gatilho. O `alt` da foto fica VAZIO de propósito:
            ela é decoração do botão, e descrevê-la faria o leitor de tela anunciar
            a pessoa duas vezes. */}
        <span className="sr-only">Sua conta, {nome}</span>
      </button>

      {/* Sempre no DOM, só escondido: montar e desmontar mataria a transição e
          faria o leitor de tela anunciar a região surgindo do nada. */}
      <div id={idPainel} className={styles.painel} hidden={!aberto}>
        {/* O NOME acompanha o papel. O menu abre de um retrato, e um retrato sem
            nome ao lado do papel deixa em aberto de quem é a conta — que é
            exatamente a pergunta que se faz antes de clicar em "Sair". */}
        <div className={styles.identidade}>
          <p className={styles.nome}>{nome}</p>
          <p className={styles.papel}>{papel}</p>
        </div>

        <div className={styles.itens}>
          <Link to="/perfil" className={styles.item} onClick={() => setAberto(false)}>
            <UserIcon size={17} aria-hidden="true" />
            Meu perfil
          </Link>

          <button
            type="button"
            className={`${styles.item} ${styles.sair}`}
            onClick={() => {
              setAberto(false);
              onSair();
            }}
          >
            <LogoutIcon size={17} aria-hidden="true" />
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
