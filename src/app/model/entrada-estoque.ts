import { Fornecedor } from './fornecedor';
import { Lote } from './lote';
import { Movimentacao } from './movimentacao';

export interface EntradaEstoque extends Movimentacao {
  id?: number;
  lote: Lote;
  fornecedor: Fornecedor | { id: number };
  quantidade: number;
  valorUnitario?: number | null;
  // Só quando foi lançada por uma nota
  notaFiscal?: { id: number; numero: string; serie: string } | null;
  dataEntrada?: string;
}
