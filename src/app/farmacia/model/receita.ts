// Receita da alta do hospital que ainda tem algo a entregar
export interface ReceitaAberta {
  id: number;
  emitidaEm: string;
  validaAte: string;
  prescritor: string;
  registroPrescritor: string | null;
  itens: ItemReceitaAberta[];
}

// Sem produtoId, está fora da lista e não é entregue aqui
export interface ItemReceitaAberta {
  id: number;
  produtoId: number | null;
  medicamento: string;
  comoUsar: string;
  dias: number | null;
  quantidade: number;
  entregue: number;
  controlado: boolean;
}
