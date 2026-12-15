/** "1 paciente ativo", "3 pacientes ativos", "Nenhum…" fica com quem chama. */
export const quantos = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;
