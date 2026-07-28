/** Conselhos regionais de fisioterapia (CREFITO 1 a 18). */
export const PHYSIO_COUNCILS: readonly string[] = Array.from(
  { length: 18 },
  (_, i) => `CREFITO-${i + 1}`,
);
