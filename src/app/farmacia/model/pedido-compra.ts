import { FornecedorResumo } from './fornecedor';
import { ProdutoResumo } from './produto';
import { UnidadeSaudeResumo } from './unidade-saude';

export interface PedidoCompraItem {
  produto: ProdutoResumo;
  quantidade: number;
  valorUnitario: number | null;
  quantidadeRecebida: number;
}

export interface PedidoCompra {
  id: number;
  // CNPJ e endereço saem no pedido impresso
  fornecedor: FornecedorResumo & { cnpj: string };
  unidadeSaude: UnidadeSaudeResumo & { endereco: string };
  status: string;
  previsaoEntrega: string | null;
  observacao: string | null;
  dataPedido: string;
  usuario: { id: number; nome: string };
  encerradoEm: string | null;
  encerradoPor: { id: number; nome: string } | null;
  motivoEncerramento: string | null;
  itens: PedidoCompraItem[];
}

export interface NovoPedidoCompra {
  fornecedorId: number;
  unidadeSaudeId: number;
  previsaoEntrega: string | null;
  observacao: string | null;
  itens: { produtoId: number; quantidade: number; valorUnitario: number | null }[];
}

// Quantidades de toda a rede, na menor unidade do produto
export interface SugestaoCompra {
  produtoId: number;
  nome: string;
  concentracao: string | null;
  estoqueMinimo: number;
  consumoMensal: number;
  saldo: number;
  aReceber: number;
  diasDeEstoque: number | null;
  sugerido: number;
}

// Item da tela de novo pedido; pode vir da sugestão
export interface ItemPedido {
  produto: { id: number; nome: string; concentracao: string | null };
  quantidade: number | null;
  valorUnitario: number | null;
}
