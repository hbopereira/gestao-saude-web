import { Fornecedor } from './fornecedor';
import { Movimentacao } from './movimentacao';
import { UnidadeSaude } from './unidade-saude';

export interface NotaFiscal extends Movimentacao {
  id: number;
  fornecedor: Fornecedor;
  unidadeSaude: UnidadeSaude;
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
