import { Produto } from './produto';
import { UnidadeSaude } from './unidade-saude';

export interface Lote {
  id?: number;
  produto: Produto | { id: number };
  unidadeSaude: UnidadeSaude | { id: number };
  numero: string;
  validade: string;
  quantidade?: number;
  valorUnitario?: number | null;
  cnpjFabricante?: string | null;
}
