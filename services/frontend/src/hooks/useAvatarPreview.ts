import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { validarAvatar } from '../lib/storage';

type UseAvatarPreview = {
  /** Ligado ao `<input type="file">` escondido. */
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** URL da imagem escolhida agora, ou `null`. */
  preview: string | null;
  /** Mensagem de recusa da validação, ou string vazia. */
  erro: string;
  /** Abre o seletor de arquivo do sistema. */
  abrirSeletor: () => void;
  /** `onChange` do input: valida, gera a pré-visualização e avisa o pai. */
  aoEscolherArquivo: (evento: ChangeEvent<HTMLInputElement>) => void;
};

/**
 * Estado da escolha de avatar: validação, pré-visualização e erro.
 *
 * Mora fora do componente por dois motivos que se somam. O de leitura é que o
 * `AvatarUpload` desenha dois layouts diferentes, e misturar as ramificações de
 * render com as de validação deixava uma função que ninguém conseguia ler
 * inteira. O outro é a posse da URL, explicada abaixo.
 *
 * Está em `hooks/`, e não na pasta do `AvatarUpload`, porque tem dois donos: o
 * disco do cadastro e o avatar de `/perfil`. A regra de posse abaixo é a mesma
 * nos dois, e ela é o tipo de coisa que não pode existir em duas cópias.
 *
 * ---- Quem é dono da URL de objeto ----
 *
 * `URL.createObjectURL` segura o arquivo inteiro na memória até alguém revogar,
 * e nada o coleta sozinho: a URL vive enquanto o documento viver. Aqui a ref é
 * a dona, e ela é a única.
 *
 * A versão anterior criava e revogava DENTRO do updater do `useState`
 * (`setPreview((prev) => { if (prev) revoke(prev); return createObjectURL(f) })`).
 * Updater de estado precisa ser puro, e o StrictMode executa cada um duas vezes
 * de propósito, justamente para expor isso: eram criadas DUAS URLs por foto
 * escolhida, o React guardava a segunda e a primeira ficava sem dono, viva até
 * a aba fechar. Uma foto de 15 MB trocada algumas vezes durante o cadastro
 * segurava dezenas de megabytes que nada mais alcançava.
 *
 * Agora quem cria e revoga é o handler, que é evento e pode ter efeito
 * colateral, e a ref guarda a URL viva para o desmonte encontrar.
 */
export function useAvatarPreview(onChange?: (file: File | null) => void): UseAvatarPreview {
  const inputRef = useRef<HTMLInputElement>(null);
  const urlViva = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [erro, setErro] = useState('');

  /* Só no desmonte: a ref sempre aponta para a única URL que não foi revogada,
     então não há dependência para reagir nem cleanup rodando a cada troca. */
  useEffect(() => {
    return () => {
      if (urlViva.current) URL.revokeObjectURL(urlViva.current);
      urlViva.current = null;
    };
  }, []);

  const trocarPreview = (nova: string | null) => {
    if (urlViva.current) URL.revokeObjectURL(urlViva.current);
    urlViva.current = nova;
    setPreview(nova);
  };

  const abrirSeletor = () => inputRef.current?.click();

  const aoEscolherArquivo = (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0] ?? null;
    setErro('');

    // Validar aqui, e não só no envio, evita subir 40 MB para o servidor recusar depois.
    const problema = arquivo ? validarAvatar(arquivo) : null;
    if (problema) {
      setErro(problema);
      evento.target.value = '';
      trocarPreview(null);
      onChange?.(null);
      return;
    }

    trocarPreview(arquivo ? URL.createObjectURL(arquivo) : null);
    onChange?.(arquivo);
  };

  return { inputRef, preview, erro, abrirSeletor, aoEscolherArquivo };
}
