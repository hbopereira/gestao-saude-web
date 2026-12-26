import { ProdutoResumo } from './produto';
import { UnidadeSaudeResumo } from './unidade-saude';

export interface Lote {
  id: number;
  produto: ProdutoResumo;
  unidadeSaude: UnidadeSaudeResumo;
  numero: string;
  validade: string;
  quantidade: number;
}
