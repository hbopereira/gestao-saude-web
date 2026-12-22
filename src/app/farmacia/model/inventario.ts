import { Lote } from './lote';
import { Produto } from './produto';
import { UnidadeSaude } from './unidade-saude';

export type StatusInventario = 'ABERTO' | 'CONCLUIDO' | 'CANCELADO';

export interface Inventario {
  id: number;
  unidadeSaude: UnidadeSaude;
  status: StatusInventario;
  dataAbertura: string;
  abertoPor: { id: number; nome: string };
  finalizadoEm: string | null;
  finalizadoPor: { id: number; nome: string } | null;
  justificativa: string | null;
}

export interface InventarioItem {
  id: number;
  lote: Lote & { produto: Produto };
  // Saldo quando a contagem foi digitada; nulo enquanto não for contado
  saldoSistema: number | null;
  quantidadeContada: number | null;
  diferenca: number | null;
}

export interface ResumoInventario {
  total: number;
  contados: number;
  divergentes: number;
}
