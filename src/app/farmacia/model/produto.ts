export interface Produto {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  tipo: 'MEDICAMENTO' | 'INSUMO' | '';
  nome: string;
  principioAtivo: string | null;
  concentracao: string | null;
  formaFarmaceutica: string | null;
  listaControle?: string | null;
  prazoReceita?: string | null;
  codigoCatmat?: string | null;
  componenteBnafar?: string | null;
  estoqueMinimo: number | null;
  ativo?: boolean;
}

// O que as outras telas mostram do produto
export interface ProdutoResumo {
  id: number;
  nome: string;
  concentracao: string | null;
  tipo: 'MEDICAMENTO' | 'INSUMO';
  listaControle: string | null;
}
