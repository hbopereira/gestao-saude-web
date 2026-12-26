import { Lote } from './lote';
import { Movimentacao } from './movimentacao';

export interface SaidaEstoque extends Movimentacao {
  id: number;
  lote: Lote;
  tipo: string;
  quantidade: number;
  observacao: string | null;
  dataSaida: string;
}

export interface NovaSaidaEstoque {
  lote: { id: number };
  tipo: string;
  quantidade: number;
  observacao: string | null;
}
