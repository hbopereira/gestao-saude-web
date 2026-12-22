export interface Produto {
  id?: number;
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
