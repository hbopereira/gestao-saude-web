import { Pagina } from './pagina';

export type TipoColuna = 'TEXTO' | 'NUMERO' | 'VALOR' | 'DATA' | 'DATA_HORA';
export type ValorRelatorio = string | number | null;

export interface Relatorio {
  titulo: string;
  filtros: string[];
  colunas: { titulo: string; tipo: TipoColuna }[];
  linhas: ValorRelatorio[][];
  totais: ValorRelatorio[] | null;
  // Só vem quando as linhas são uma página do relatório
  page?: Pagina<never>['page'] | null;
}

export interface FiltroRelatorio {
  tipo: string;
  inicio: string | null;
  fim: string;
  unidadeSaudeId: number | null;
  produtoId: number | null;
}
