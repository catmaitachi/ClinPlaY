/** Conselho como `GET /api/admin/conselhos` o devolve. */
export type ConselhoAdmin = {
  id: string;
  nome: string;
  numero: string;
  uf: string;
  /**
   * Quantos fisioterapeutas estão vinculados. Vem CONTADO do servidor a cada
   * leitura, e não de uma coluna de total no conselho: número guardado é número
   * que envelhece, e o pior defeito possível desta tela é uma estatística que
   * ninguém consegue provar errada.
   */
  fisioterapeutas: number;
};

/** Corpo de criação e de edição. O PUT substitui, então os dois são iguais. */
export type ConselhoRequest = {
  nome: string;
  numero: string;
  uf: string;
};
