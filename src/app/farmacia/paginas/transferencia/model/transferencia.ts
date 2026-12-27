import { Lote } from '../../../model/lote';
import { UnidadeSaudeResumo } from '../../../model/unidade-saude';

export interface NovaTransferencia {
  origemId: number;
  destinoId: number;
  observacao: string | null;
  itens: { loteId: number; quantidade: number }[];
}

export interface Transferencia {
  id: number;
  origem: UnidadeSaudeResumo;
  destino: UnidadeSaudeResumo;
  status: string;
  observacao: string | null;
  dataEnvio: string;
  enviadaPor: { id: number; nome: string };
  finalizadaEm: string | null;
  finalizadaPor: { id: number; nome: string } | null;
  motivoCancelamento: string | null;
  itens: { lote: Lote; quantidade: number }[];
}
