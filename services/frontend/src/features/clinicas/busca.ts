/*
 * A busca das listas do painel (pacientes, profissionais, exercícios e
 * acompanhamentos): filtra no navegador o que o painel já trouxe. Sem acento e sem
 * caixa, para "lucia" achar "Lúcia", e por palavras, para "ana sil" achar
 * "Ana Paula Silva".
 */

/** Minúsculas, sem acento e sem espaço nas pontas. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Cada palavra do termo aparece em algum dos textos. Termo vazio combina com tudo. */
export function combina(termo: string, ...textos: Array<string | null | undefined>): boolean {
  const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return true;
  const alvo = normalizar(textos.filter(Boolean).join(' '));
  return palavras.every((p) => alvo.includes(p));
}
