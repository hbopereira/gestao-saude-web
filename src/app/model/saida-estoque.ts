import { Lote } from './lote';
import { Movimentacao } from './movimentacao';

export interface SaidaEstoque extends Movimentacao {
  id?: number;
  lote: Lote | { id: number };
  tipo: string;
  quantidade: number;
  observacao: string | null;
  dataSaida?: string;
  // Só em dispensação
  diasTratamento?: number | null;
}
