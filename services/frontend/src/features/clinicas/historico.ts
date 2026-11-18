import type { NomeSimbolo } from '../../components/ui/Simbolo/nomes.ts';
import { combina } from './busca.ts';
import type { EventoDoHistorico, TipoDeEvento } from './types.ts';

/*
 * O que a tela do histórico faz com os eventos que o painel trouxe: agrupar por
 * categoria, filtrar e separar por dia. Puro e testado; a tela só desenha.
 */

export type CategoriaDoHistorico = 'vinculos' | 'permissoes' | 'exercicios' | 'tratamentos' | 'clinica';

export const CATEGORIAS: ReadonlyArray<{ id: CategoriaDoHistorico; nome: string }> = [
  { id: 'vinculos', nome: 'Vínculos' },
  { id: 'permissoes', nome: 'Permissões' },
  { id: 'tratamentos', nome: 'Acompanhamentos' },
  { id: 'exercicios', nome: 'Exercícios' },
  { id: 'clinica', nome: 'Clínica' },
];

export const CATEGORIA_DO_TIPO: Record<TipoDeEvento, CategoriaDoHistorico> = {
  VINCULO_APROVADO: 'vinculos',
  VINCULO_RECUSADO: 'vinculos',
  VINCULO_DESATIVADO: 'vinculos',
  VINCULO_REATIVADO: 'vinculos',
  PERMISSAO_ALTERADA: 'permissoes',
  EXERCICIO_CRIADO: 'exercicios',
  EXERCICIO_EDITADO: 'exercicios',
  EXERCICIO_EXCLUIDO: 'exercicios',
  TRATAMENTO_PROPOSTO: 'tratamentos',
  TRATAMENTO_INICIADO: 'tratamentos',
  TRATAMENTO_EDITADO: 'tratamentos',
  TRATAMENTO_FINALIZADO: 'tratamentos',
  TRATAMENTO_TRANSFERIDO: 'tratamentos',
  PRESCRICAO_ADICIONADA: 'tratamentos',
  PRESCRICAO_ALTERADA: 'tratamentos',
  CLINICA_CRIADA: 'clinica',
  CLINICA_EDITADA: 'clinica',
  POSSE_PASSADA: 'permissoes',
};

/** O ícone diz a ação antes da frase: entrar, sair, permissão, exercício, acompanhamento, clínica. */
export const ICONE_DO_TIPO: Record<TipoDeEvento, NomeSimbolo> = {
  VINCULO_APROVADO: 'how_to_reg',
  VINCULO_RECUSADO: 'close',
  VINCULO_DESATIVADO: 'block',
  VINCULO_REATIVADO: 'check',
  PERMISSAO_ALTERADA: 'key',
  EXERCICIO_CRIADO: 'add',
  EXERCICIO_EDITADO: 'edit',
  EXERCICIO_EXCLUIDO: 'delete',
  TRATAMENTO_PROPOSTO: 'clinical_notes',
  TRATAMENTO_INICIADO: 'trending_up',
  TRATAMENTO_EDITADO: 'edit',
  TRATAMENTO_FINALIZADO: 'flag',
  TRATAMENTO_TRANSFERIDO: 'autorenew',
  PRESCRICAO_ADICIONADA: 'playlist_add',
  PRESCRICAO_ALTERADA: 'tune',
  CLINICA_CRIADA: 'domain',
  CLINICA_EDITADA: 'edit',
  POSSE_PASSADA: 'workspace_premium',
};

export type FiltroDoHistorico = { categoria: CategoriaDoHistorico | 'tudo'; autor: string; busca: string };

export const SEM_FILTRO: FiltroDoHistorico = { categoria: 'tudo', autor: '', busca: '' };

/** Quem aparece como autor, sem repetir, em ordem alfabética: as opções do filtro "quem fez". */
export function autoresDoHistorico(eventos: readonly EventoDoHistorico[]): string[] {
  return [...new Set(eventos.map((e) => e.autor.nome))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/** Quantos eventos há em cada categoria, para o filtro dizer onde há o quê. */
export function contarPorCategoria(eventos: readonly EventoDoHistorico[]): Record<CategoriaDoHistorico, number> {
  const conta = { vinculos: 0, permissoes: 0, exercicios: 0, tratamentos: 0, clinica: 0 };
  for (const e of eventos) conta[CATEGORIA_DO_TIPO[e.tipo]]++;
  return conta;
}

/** Categoria, autor e um termo livre que procura no autor, na ação e no alvo. */
export function filtrarHistorico(eventos: readonly EventoDoHistorico[], f: FiltroDoHistorico): EventoDoHistorico[] {
  return eventos.filter(
    (e) =>
      (f.categoria === 'tudo' || CATEGORIA_DO_TIPO[e.tipo] === f.categoria) &&
      (!f.autor || e.autor.nome === f.autor) &&
      combina(f.busca, e.autor.nome, e.acao, e.alvo?.nome),
  );
}

/** Os eventos separados por dia, na ordem em que vieram (o servidor manda do mais recente). */
export function porDia(eventos: readonly EventoDoHistorico[]): Array<[string, EventoDoHistorico[]]> {
  const dias = new Map<string, EventoDoHistorico[]>();
  for (const e of eventos) {
    const dia = e.quando.slice(0, 10);
    dias.set(dia, [...(dias.get(dia) ?? []), e]);
  }
  return [...dias.entries()];
}
