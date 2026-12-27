import { FornecedorResumo } from '../../../model/fornecedor';
import { Lote } from '../../../model/lote';
import { Movimentacao } from '../../../model/movimentacao';
import { UnidadeSaudeResumo } from '../../../model/unidade-saude';

export interface NotaFiscal extends Movimentacao {
  id: number;
  fornecedor: FornecedorResumo;
  unidadeSaude: UnidadeSaudeResumo;
  pedidoCompra: { id: number } | null;
  numero: string;
  serie: string;
  dataEmissao: string;
  valorTotal: number;
  observacao: string | null;
  dataRegistro: string;
}

export interface NovaNotaFiscal {
  fornecedorId: number;
  unidadeSaudeId: number;
  pedidoCompraId: number | null;
  numero: string;
  serie: string;
  dataEmissao: string;
  valorTotal: number;
  observacao: string | null;
  itens: {
    produtoId: number;
    numeroLote: string;
    validade: string;
    quantidade: number;
    valorUnitario: number;
    cnpjFabricante: string | null;
  }[];
}

// Cada item da nota é uma entrada de estoque
export interface ItemLancado {
  id: number;
  lote: Lote;
  quantidade: number;
  valorUnitario: number;
  estornadoEm: string | null;
}
