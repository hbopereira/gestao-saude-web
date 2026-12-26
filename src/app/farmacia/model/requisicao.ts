import { Lote } from './lote';
import { ProdutoResumo } from './produto';
import { UnidadeSaudeResumo } from './unidade-saude';

export interface NovaRequisicao {
  solicitanteId: number;
  fornecedoraId: number;
  observacao: string | null;
  itens: { produtoId: number; quantidade: number }[];
}

export interface Requisicao {
  id: number;
  solicitante: UnidadeSaudeResumo;
  fornecedora: UnidadeSaudeResumo;
  status: string;
  observacao: string | null;
  dataRequisicao: string;
  solicitadaPor: { id: number; nome: string };
  // Criada no atendimento; o saldo entra quando ela for recebida
  transferencia: { id: number; status: string } | null;
  finalizadaEm: string | null;
  finalizadaPor: { id: number; nome: string } | null;
  motivoCancelamento: string | null;
  itens: { produto: ProdutoResumo; quantidade: number; quantidadeAtendida: number | null }[];
}

export interface SugestaoLote {
  lote: Lote;
  quantidade: number;
}
