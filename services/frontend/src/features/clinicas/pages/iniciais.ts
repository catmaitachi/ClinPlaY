/** Duas letras para o avatar: primeira e última palavra ("Marina D." vira MD). */
export function iniciais(nome: string): string {
  const partes = nome.replace(/\./g, '').split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes.at(-1)![0] : '')).toUpperCase();
}
