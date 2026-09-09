import { AVATAR_MAX_BYTES, AVATAR_TIPOS_ACEITOS, formatarMegabytes } from '../../../../lib/storage';
import { useAvatarPreview } from '../../../../hooks/useAvatarPreview';
import { CameraIcon, UserIcon } from '../../../../components/ui/icons';
import { RecorteAvatarSobDemanda } from '../../../../components/ui/RecorteAvatar/RecorteAvatarSobDemanda';
import styles from './PerfilCabecalho.module.css';

type AvatarPerfilProps = {
  /** URL já salva no perfil, ou `undefined` para o disco vazio. */
  url?: string;
  /** Em edição o disco vira campo: aceita clique e mostra o badge de câmera. */
  editavel: boolean;
  /** Recebe o arquivo já validado, ou `null` quando a escolha é descartada. */
  onChange: (arquivo: File | null) => void;
};

/**
 * O disco do avatar, a peça que liga o banner ao cartão: ele fica sobre a borda
 * dos dois, metade em cada.
 *
 * Vive na pasta do cabeçalho e compartilha o CSS module dele, como o
 * `DiscoAvatar` faz no `AvatarUpload`: é a mesma peça, não um componente do
 * sistema. O que ele NÃO reaproveita é o `DiscoAvatar`, cujos dois tamanhos são
 * fixos em 56 e 86px e cuja moldura tracejada é a de um campo de formulário
 * vazio; aqui o disco é o retrato da pessoa, com anel sólido em `--cp-bg` para
 * se separar da lava lamp.
 *
 * O que ele reaproveita é o `useAvatarPreview`, e isso é o que importa: a posse
 * da URL de objeto, que sem dono revoga tarde e segura megabytes na memória.
 *
 * Em leitura ele é uma `<img>`, sem botão nenhum. Em edição vira um `<button>`
 * sobre um `<input type="file">` de verdade, então teclado e leitor de tela
 * continuam tendo o alvo que sempre tiveram.
 */
export function AvatarPerfil({ url, editavel, onChange }: AvatarPerfilProps) {
  const { inputRef, preview, erro, abrirSeletor, aoEscolherArquivo, recorte, confirmarRecorte, cancelarRecorte } =
    useAvatarPreview(onChange);
  const imagem = preview ?? url ?? null;

  const conteudo = imagem ? (
    <img src={imagem} alt="" className={styles.avatarImagem} />
  ) : (
    /* O ícone vai DENTRO de uma placa, e não recebe a classe dele mesmo: com
       largura e altura de 100% num `<svg>`, o desenho estica em vez de ficar
       centrado numa peça do tamanho do disco. */
    <span className={styles.avatarVazio}>
      <UserIcon size={54} aria-hidden="true" />
    </span>
  );

  /* O wrapper existe nos DOIS modos, mesmo sem nada além do disco em leitura:
     é ele que carrega a subida sobre a borda do banner. Com a margem negativa
     no próprio disco, o texto de apoio da edição era puxado para cima e
     aparecia por cima da foto. */
  if (!editavel) {
    return (
      <div className={styles.avatarCampo}>
        <div className={styles.avatar}>{conteudo}</div>
      </div>
    );
  }

  return (
    <div className={styles.avatarCampo}>
      <button
        type="button"
        className={`${styles.avatar} ${styles.avatarBotao}`}
        onClick={abrirSeletor}
        aria-label={imagem ? 'Trocar foto do perfil' : 'Adicionar foto do perfil'}
      >
        {conteudo}
        <span className={styles.avatarBadge} aria-hidden="true">
          <CameraIcon size={18} />
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_TIPOS_ACEITOS.join(',')}
        hidden
        onChange={aoEscolherArquivo}
      />

      {/* O erro toma o lugar do limite, e não se soma a ele: duas linhas de
          apoio sob um disco de 132px empurrariam o nome para baixo a cada
          arquivo recusado. */}
      <span className={erro ? styles.avatarErro : styles.avatarHint} role={erro ? 'alert' : undefined}>
        {erro || `Até ${formatarMegabytes(AVATAR_MAX_BYTES)}`}
      </span>

      {/* Montado só enquanto há foto esperando recorte. O `<dialog>` se põe na
          camada superior sozinho, então o lugar dele no JSX não importa para o
          empilhamento — e aqui ele fica junto do campo a que pertence. */}
      {recorte && (
        <RecorteAvatarSobDemanda
          url={recorte.url}
          nome={recorte.nome}
          onConcluir={confirmarRecorte}
          onCancelar={cancelarRecorte}
        />
      )}
    </div>
  );
}
