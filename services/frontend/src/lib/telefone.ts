/** "(11) 98765-4321" enquanto se digita; o servidor guarda só os números. */
export function mascaraDeTelefone(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Os números guardados ("31998765432"), do jeito que se lê. Com DDI (13 dígitos), o 55 sai. */
export function telefoneLegivel(numeros: string): string {
  const d = numeros.replace(/\D/g, '');
  return mascaraDeTelefone(d.length > 11 && d.startsWith('55') ? d.slice(2) : d);
}
