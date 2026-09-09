import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { validarAvatar } from '../lib/storage';

/** A imagem esperando recorte. `null` quando não há diálogo aberto. */
type Recorte = { url: string; nome: string };

type UseAvatarPreview = {
  /** Ligado ao `<input type="file">` escondido. */
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** URL da imagem JÁ RECORTADA, ou `null`. */
  preview: string | null;
  /** Mensagem de recusa da validação, ou string vazia. */
  erro: string;
  /** Abre o seletor de arquivo do sistema. */
  abrirSeletor: () => void;
  /** `onChange` do input: valida e abre o recorte. */
  aoEscolherArquivo: (evento: ChangeEvent<HTMLInputElement>) => void;
  /** Enquanto não for `null`, quem usa o hook deve montar o `RecorteAvatar`. */
  recorte: Recorte | null;
  /** O `onConcluir` do recorte: troca a pré-visualização e avisa o pai. */
  confirmarRecorte: (arquivo: File) => void;
  /** O `onCancelar` do recorte: descarta a escolha sem tocar no que já havia. */
  cancelarRecorte: () => void;
};

/**
 * Estado da escolha de avatar: validação, recorte e pré-visualização.
 *
 * Mora fora do componente por dois motivos que se somam. O de leitura é que o
 * `AvatarUpload` desenha dois layouts diferentes, e misturar as ramificações de
 * render com as de validação deixava uma função que ninguém conseguia ler
 * inteira. O outro é a posse das URLs, explicada abaixo.
 *
 * Está em `hooks/`, e não na pasta do `AvatarUpload`, porque tem dois donos: o
 * disco do cadastro e o avatar de `/perfil`. A regra de posse abaixo é a mesma
 * nos dois, e ela é o tipo de coisa que não pode existir em duas cópias.
 *
 * ---- O arquivo que sobe NÃO é o que a pessoa escolheu ----
 *
 * Entre a escolha e o `onChange` entrou o `RecorteAvatar`: o que sai daqui é o
 * quadrado que a pessoa centralizou, já convertido (ver `lib/imagem.ts`). Antes
 * o original subia inteiro e quem cortava era o `object-fit: cover` de quem o
 * mostrava, ou seja, o navegador pegava o centro geométrico e a pessoa não tinha
 * como discordar.
 *
 * O hook não RENDERIZA o diálogo — ele só diz que há um recorte pendente. Quem
 * monta é o componente, porque é ele que sabe onde no JSX a peça cabe.
 *
 * ---- Quem é dono das URLs de objeto ----
 *
 * `URL.createObjectURL` segura o arquivo inteiro na memória até alguém revogar,
 * e nada o coleta sozinho: a URL vive enquanto o documento viver. Aqui as refs
 * são as donas, e são as únicas.
 *
 * São DUAS agora, com vidas diferentes, e confundi-las vaza justamente o arquivo
 * grande: a `urlOriginal` aponta para o que a pessoa escolheu (a foto de 8 MB) e
 * morre assim que o recorte termina ou é cancelado; a `urlPreview` aponta para o
 * recortado (uns poucos kB) e vive até a próxima troca ou o desmonte.
 *
 * A versão anterior criava e revogava DENTRO do updater do `useState`. Updater
 * de estado precisa ser puro, e o StrictMode executa cada um duas vezes de
 * propósito, justamente para expor isso: eram criadas DUAS URLs por foto
 * escolhida, o React guardava a segunda e a primeira ficava sem dono, viva até a
 * aba fechar. Hoje quem cria e revoga é o handler, que é evento e pode ter
 * efeito colateral.
 */
export function useAvatarPreview(onChange?: (file: File | null) => void): UseAvatarPreview {
  const inputRef = useRef<HTMLInputElement>(null);
  const urlPreview = useRef<string | null>(null);
  const urlOriginal = useRef<string | null>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [recorte, setRecorte] = useState<Recorte | null>(null);

  /* Só no desmonte: as refs sempre apontam para as únicas URLs não revogadas,
     então não há dependência para reagir nem cleanup rodando a cada troca. */
  useEffect(() => {
    return () => {
      if (urlPreview.current) URL.revokeObjectURL(urlPreview.current);
      if (urlOriginal.current) URL.revokeObjectURL(urlOriginal.current);
      urlPreview.current = null;
      urlOriginal.current = null;
    };
  }, []);

  const trocarPreview = (nova: string | null) => {
    if (urlPreview.current) URL.revokeObjectURL(urlPreview.current);
    urlPreview.current = nova;
    setPreview(nova);
  };

  const soltarOriginal = () => {
    if (urlOriginal.current) URL.revokeObjectURL(urlOriginal.current);
    urlOriginal.current = null;
  };

  /* Limpar o input é o que permite escolher O MESMO arquivo de novo: sem isso o
     `change` não dispara na segunda vez, e quem cancelou o recorte por engano
     fica sem conseguir reabrir a mesma foto. */
  const limparInput = () => {
    if (inputRef.current) inputRef.current.value = '';
  };

  const abrirSeletor = () => inputRef.current?.click();

  const aoEscolherArquivo = (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0] ?? null;
    setErro('');

    // Validar aqui, e não só no envio, evita subir 40 MB para o servidor recusar depois.
    const problema = arquivo ? validarAvatar(arquivo) : null;
    if (problema) {
      setErro(problema);
      limparInput();
      return;
    }

    if (!arquivo) return;

    soltarOriginal();
    urlOriginal.current = URL.createObjectURL(arquivo);
    setRecorte({ url: urlOriginal.current, nome: arquivo.name });
  };

  const confirmarRecorte = (arquivo: File) => {
    setRecorte(null);
    soltarOriginal();
    limparInput();
    trocarPreview(URL.createObjectURL(arquivo));
    onChange?.(arquivo);
  };

  /* Cancelar não mexe no que já estava escolhido, e é de propósito: desistir de
     recortar uma foto nova não pode apagar a que já estava valendo. */
  const cancelarRecorte = () => {
    setRecorte(null);
    soltarOriginal();
    limparInput();
  };

  return {
    inputRef,
    preview,
    erro,
    abrirSeletor,
    aoEscolherArquivo,
    recorte,
    confirmarRecorte,
    cancelarRecorte,
  };
}
