import { Lote } from './lote';

// Linha montada na tela de dispensação ou transferência, antes de enviar
export interface ItemLote {
  lote: Lote;
  quantidade: number;
  // Só na dispensação: quantos dias a quantidade cobre
  diasTratamento: number | null;
}
