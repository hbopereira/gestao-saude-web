export interface UnidadeSaude {
  id?: number;
  nome: string;
  cnes: string | null;
  tipo: string;
  endereco: string;
  ativo?: boolean;
}
