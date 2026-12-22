import { Lote } from './lote';
import { UnidadeSaude } from './unidade-saude';

export interface NovaTransferencia {
  origemId: number;
  destinoId: number;
  observacao: string | null;
  itens: { loteId: number; quantidade: number }[];
}

export interface Transferencia {
  id: number;
  origem: UnidadeSaude;
  destino: UnidadeSaude;
  status: string;
  observacao: string | null;
  dataEnvio: string;
  enviadaPor: { id: number; nome: string };
  finalizadaEm: string | null;
  finalizadaPor: { id: number; nome: string } | null;
  motivoCancelamento: string | null;
  itens: { id: number; lote: Lote; quantidade: number }[];
}
