import { FornecedorResumo } from '../../../model/fornecedor';
import { Lote } from '../../../model/lote';
import { Movimentacao } from '../../../model/movimentacao';

export interface EntradaEstoque extends Movimentacao {
  id: number;
  lote: Lote;
  fornecedor: FornecedorResumo;
  quantidade: number;
  // Só quando foi lançada por uma nota
  notaFiscal: { numero: string } | null;
  dataEntrada: string;
}

export interface NovaEntradaEstoque {
  lote: {
    produto: { id: number };
    unidadeSaude: { id: number };
    numero: string;
    validade: string;
    cnpjFabricante: string | null;
  };
  fornecedor: { id: number };
  quantidade: number;
  valorUnitario: number | null;
}
