import { Lote } from './lote';
import { Produto } from './produto';
import { UnidadeSaude } from './unidade-saude';

export interface NovaRequisicao {
  solicitanteId: number;
  fornecedoraId: number;
  observacao: string | null;
  itens: { produtoId: number; quantidade: number }[];
}

export interface Requisicao {
  id: number;
  solicitante: UnidadeSaude;
  fornecedora: UnidadeSaude;
  status: string;
  observacao: string | null;
  dataRequisicao: string;
  solicitadaPor: { id: number; nome: string };
  // Criada no atendimento; o saldo entra quando ela for recebida
  transferencia: { id: number; status: string } | null;
  finalizadaEm: string | null;
  finalizadaPor: { id: number; nome: string } | null;
  motivoCancelamento: string | null;
  itens: { id: number; produto: Produto; quantidade: number; quantidadeAtendida: number | null }[];
}

export interface SugestaoLote {
  lote: Lote;
  quantidade: number;
}
