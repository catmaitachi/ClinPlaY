import { useEffect, useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { PaginaDocumento } from '../../components/PaginaDocumento/PaginaDocumento';

type DocumentoPublico = {
  tipo: string;
  titulo: string;
  versao: string;
  conteudo: string;
  publicadoEm: string;
};

/* `fetch` puro, e não `lib/api`, de propósito: esta página é pública e fica fora do
   `AuthShell` — importar o wrapper arrastaria o SDK do Supabase para o pacote de quem
   só quer ler o termo (ver "Divisão de código" no CLAUDE.md). O endpoint é aberto. */
const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

/** O que vai depois de "Última revisão:": o dia da publicação e a versão que o aceite registra. */
function revisao(documento: DocumentoPublico): string {
  const dia = new Date(documento.publicadoEm).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `${dia} (versão ${documento.versao})`;
}

/**
 * O Termo de Consentimento para dados de saúde (RNF09), como o servidor o versiona:
 * o texto vem de `GET /api/documentos/vigentes` — a MESMA versão que o cadastro e a
 * tela de aceite registram (IDE-17). Um texto duplicado aqui divergiria dela.
 */
export function ConsentimentoPage() {
  const [documento, setDocumento] = useState<DocumentoPublico | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let cancelado = false;
    fetch(`${baseUrl}/api/documentos/vigentes`)
      .then((resposta) => (resposta.ok ? resposta.json() : Promise.reject(resposta)))
      .then((documentos: DocumentoPublico[]) => {
        if (cancelado) return;
        setDocumento(documentos.find((d) => d.tipo === 'CONSENTIMENTO_SAUDE') ?? null);
        setErro(!documentos.some((d) => d.tipo === 'CONSENTIMENTO_SAUDE'));
      })
      .catch(() => {
        if (!cancelado) setErro(true);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <PaginaDocumento
      titulo="Termo de Consentimento para dados de saúde"
      resumo="O que o ClinPlaY registra sobre a sua saúde, para quê, e como revogar."
      atualizadoEm={documento ? revisao(documento) : undefined}
    >
      {erro && (
        <Callout tom="erro" titulo="Não foi possível carregar o termo">
          Recarregue a página. Se o problema continuar, escreva para{' '}
          <a href="mailto:suporte@clinplay.com.br">suporte@clinplay.com.br</a>.
        </Callout>
      )}

      {!documento && !erro && <p>Carregando o documento…</p>}

      {documento?.conteudo.split(/\n\s*\n/).map((paragrafo, i) => <p key={i}>{paragrafo}</p>)}
    </PaginaDocumento>
  );
}
