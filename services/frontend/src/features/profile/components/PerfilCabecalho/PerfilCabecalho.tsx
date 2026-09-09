import { useEffect, useRef, useState } from 'react';
import { DotMesh } from '../../../../components/background/DotMesh/DotMesh';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { ArrowLeftIcon, CheckCircleIcon, PencilIcon } from '../../../../components/ui/icons';
import type { Perfil } from '../../../auth/types';
import { NOME_MAX_LENGTH } from '../../../auth/utils/masks';
import { ROTULO_PAPEL, ROTULO_STATUS } from '../../constants';
import type { EdicaoPerfil } from '../../hooks/useEditarPerfil';
import { AvatarPerfil } from './AvatarPerfil';
import styles from './PerfilCabecalho.module.css';

type PerfilCabecalhoProps = {
  usuario: Perfil;
  edicao: EdicaoPerfil;
};

/**
 * Capa, avatar cruzando a divisa, nome e etiquetas.
 *
 * ---- O nome mora AQUI, e só aqui ----
 *
 * Ele já era o título da página; repeti-lo como campo "Nome" na seção de dados
 * dizia a mesma coisa duas vezes na mesma tela, e a segunda sempre parece o dado
 * de verdade, o que faz duvidar de qual dos dois vale. Editar passou a acontecer
 * no lugar onde ele aparece: em modo de edição o título vira um campo, no mesmo
 * tamanho e na mesma posição.
 *
 * ---- A capa é a única superfície colorida da página ----
 *
 * Verde da marca com a malha de pontos por cima, o mesmo par do bloco de chamada
 * final da landing. O resto da página é branco, e é daqui que vem a cor.
 */
export function PerfilCabecalho({ usuario, edicao }: PerfilCabecalhoProps) {
  const sentinelaRef = useRef<HTMLSpanElement>(null);
  const [compacto, setCompacto] = useState(false);

  /* O botão encolhe quando a capa passa por baixo dele. A sentinela marca o FIM
     da faixa, e a margem negativa desconta a altura do próprio botão: a troca
     acontece no instante em que a capa deixa de estar atrás dele, e não com a
     sentinela já escondida embaixo. */
  useEffect(() => {
    const alvo = sentinelaRef.current;
    if (!alvo || typeof IntersectionObserver === 'undefined') return;

    const observador = new IntersectionObserver(
      ([entrada]) => setCompacto(!entrada.isIntersecting),
      /* 60px = o `top` do botão (16) mais o alvo de toque (44). */
      { rootMargin: '-60px 0px 0px 0px' },
    );
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

  const rotuloStatus = ROTULO_STATUS[usuario.status];
  const profissional = usuario.dadosProfissionais;
  const { editando } = edicao;

  return (
    <header className={styles.cabecalho}>
      {/* O botão de voltar vive FORA da faixa, e isso não é arrumação: a faixa tem
          `overflow: hidden` para recortar a malha, e um filho fixo dentro dela
          fica sujeito ao recorte assim que qualquer ancestral criar um bloco de
          contenção. Aqui fora ele é fixo em relação à janela e nada o alcança. */}
      {/* A VARIANTE troca junto com o tamanho, e é o mais importante dos dois.
          Expandido ele está sobre a capa verde, onde `onColor` (véu branco
          translúcido) é a peça certa; compacto ele está sobre o branco da página,
          onde o mesmo véu some. `float` é a versão opaca com sombra, que lê como
          camada flutuante. Trocar `variant` em vez de remendar por CSS local é o
          que impede a disputa de especificidade com `.onColor:hover`. */}
      <ButtonLink
        to="/dashboard"
        variant={compacto ? 'float' : 'onColor'}
        size="sm"
        inline
        className={[styles.voltar, compacto && styles.voltarCompacto].filter(Boolean).join(' ')}
      >
        <ArrowLeftIcon size={17} aria-hidden="true" />
        <span className={styles.voltarRotulo}>Voltar</span>
      </ButtonLink>

      <div className={styles.faixa}>
        {/* A malha de pontos, e não a lava lamp. As bolhas do raymarching são
            calibradas para uma área alta; numa faixa larga e baixa elas ficam
            achatadas e ralas por mais que se aumente o raio, porque o eixo MENOR
            do quadro é que define a unidade do shader. A malha não tem esse
            problema: ela é um padrão, então uma tira dele continua sendo ele.
            É o mesmo tratamento do bloco verde da chamada final da landing. */}
        <DotMesh className={styles.malha} cor="#ffffff" espacamento={26} opacidadeBase={0.14} />

        {/* O papel como TIPOGRAFIA da capa, não como etiqueta.
            Ele fica encostado na base da faixa e a parte de baixo das letras é
            comida pelo recorte, o que faz a seção branca parecer passar por cima
            dele. É o mesmo papel semântico de antes (continua sendo o rótulo do
            tipo de conta), só que grande o bastante para ser identidade em vez de
            um chip perdido entre outros dois. */}
        <p className={styles.papel}>{ROTULO_PAPEL[usuario.papel]}</p>

        {/* Sentinela do encolhimento, encostada na base da faixa. É
            `IntersectionObserver` e não listener de rolagem, que dispararia a
            cada quadro para responder a uma pergunta de sim ou não. */}
        <span ref={sentinelaRef} className={styles.sentinela} aria-hidden="true" />

      </div>

      <div className={`${styles.identidade} ${editando ? styles.identidadeEditando : ''}`}>
        <AvatarPerfil url={usuario.avatar} editavel={editando} onChange={edicao.setAvatarNovo} />

        <div className={styles.textos}>
          {editando ? (
            /* Mesmo tamanho e mesma posição do título: a edição acontece no lugar
               do dado, não numa cópia dele em outro canto da tela. */
            <input
              className={styles.nomeCampo}
              value={edicao.valores.nome}
              onChange={(e) => edicao.setNome(e.target.value)}
              maxLength={NOME_MAX_LENGTH}
              autoComplete="name"
              aria-label="Nome completo"
              required
            />
          ) : (
            <h1 className={styles.nome}>{usuario.nome}</h1>
          )}

          {/* Só o que é EXCEÇÃO fica aqui. O papel subiu para a capa, e etiquetar
              o caso normal ensina a ignorar as etiquetas, justo as que precisam
              ser lidas. Quando não há status nem verificação, a linha some. */}
          <div className={styles.etiquetas}>
            {rotuloStatus && <Tag tone="gold">{rotuloStatus}</Tag>}

            {profissional?.verificado && (
              <Tag tone="green">
                <CheckCircleIcon size={14} aria-hidden="true" />
                Registro verificado
              </Tag>
            )}
          </div>
        </div>

        {/* Terceira coluna da identidade, não um item da linha do nome: assim ele
            encosta na borda direita do bloco independentemente de o nome ter uma
            ou três linhas. Dentro da linha, ele se movia junto com o texto e a
            página perdia a vertical da direita. */}
        {!editando && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            inline
            className={styles.editar}
            onClick={edicao.abrir}
          >
            <PencilIcon size={16} aria-hidden="true" />
            Editar perfil
          </Button>
        )}
      </div>
    </header>
  );
}
