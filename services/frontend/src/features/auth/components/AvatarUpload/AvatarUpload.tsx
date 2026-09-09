import { AVATAR_MAX_BYTES, AVATAR_TIPOS_ACEITOS, formatarMegabytes } from '../../../../lib/storage';
import { DiscoAvatar } from './DiscoAvatar';
import { useAvatarPreview } from '../../../../hooks/useAvatarPreview';
import { RecorteAvatarSobDemanda } from '../../../../components/ui/RecorteAvatar/RecorteAvatarSobDemanda';
import styles from './AvatarUpload.module.css';

type AvatarUploadProps = {
  /** 'stacked' (mobile, disco grande) ou 'row' (desktop, disco + texto). */
  layout?: 'stacked' | 'row';
  /** Recebe o arquivo já validado, ou `null` quando a escolha é descartada. */
  onChange?: (file: File | null) => void;
  /** Avatar já salvo, para pré-visualizar sem nova escolha. */
  urlAtual?: string;
};

/** Upload de avatar com pré-visualização circular. Disco tracejado + badge "+". */
export function AvatarUpload({ layout = 'stacked', onChange, urlAtual }: AvatarUploadProps) {
  const { inputRef, preview, erro, abrirSeletor, aoEscolherArquivo, recorte, confirmarRecorte, cancelarRecorte } =
    useAvatarPreview(onChange);

  const emLinha = layout === 'row';
  const imagem = preview ?? urlAtual ?? null;
  const limite = `JPG, PNG ou WEBP, até ${formatarMegabytes(AVATAR_MAX_BYTES)}.`;

  const disco = <DiscoAvatar imagem={imagem} emLinha={emLinha} onClick={abrirSeletor} />;

  /* Vai nos dois layouts porque a escolha acontece nos dois. O `<dialog>` sobe
     para a camada superior sozinho, então onde ele está no JSX não muda nada
     visualmente — o que importa é ele existir enquanto houver recorte pendente. */
  const dialogoDeRecorte = recorte && (
    <RecorteAvatarSobDemanda
      url={recorte.url}
      nome={recorte.nome}
      onConcluir={confirmarRecorte}
      onCancelar={cancelarRecorte}
    />
  );

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={AVATAR_TIPOS_ACEITOS.join(',')}
      hidden
      onChange={aoEscolherArquivo}
    />
  );

  /* O mesmo par "rótulo + estado" nos dois layouts: quando há erro ele toma o
     lugar do texto de limite e ganha `role="alert"`, para o leitor de tela
     anunciar sem o foco sair do campo. */
  const recado = (
    <span className={erro ? styles.erro : styles.hint} role={erro ? 'alert' : undefined}>
      {erro || limite}
    </span>
  );

  if (emLinha) {
    return (
      /* A linha inteira aciona o seletor de arquivo: mirar só no disco de 56px é
         desconfortável, e o texto ao lado descreve a mesma ação. O botão de
         verdade continua lá dentro, então teclado e leitor de tela seguem tendo
         um alvo próprio. */
      <div
        className={[styles.row, erro && styles.comErro].filter(Boolean).join(' ')}
        /* O clique no botão interno já chama `abrirSeletor`; sem esta guarda ele
           subiria até aqui e abriria o seletor de arquivo duas vezes. */
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('button')) abrirSeletor();
        }}
        role="presentation"
      >
        {disco}
        <div className={styles.rowText}>
          <div className={styles.title}>Adicionar avatar</div>
          {recado}
        </div>
        {input}
        {dialogoDeRecorte}
      </div>
    );
  }

  return (
    <div className={styles.stacked}>
      {disco}
      <span className={styles.caption}>Adicionar avatar</span>
      {recado}
      {input}
      {dialogoDeRecorte}
    </div>
  );
}
