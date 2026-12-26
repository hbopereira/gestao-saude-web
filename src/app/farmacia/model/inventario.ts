import { Lote } from './lote';
import { ProdutoResumo } from './produto';
import { UnidadeSaudeResumo } from './unidade-saude';

export type StatusInventario = 'ABERTO' | 'CONCLUIDO' | 'CANCELADO';

export interface Inventario {
  id: number;
  unidadeSaude: UnidadeSaudeResumo;
  status: StatusInventario;
  dataAbertura: string;
  abertoPor: { id: number; nome: string };
  finalizadoEm: string | null;
  finalizadoPor: { id: number; nome: string } | null;
  justificativa: string | null;
}

export interface InventarioItem {
  id: number;
  // Sem o saldo: quem conta não deve ver antes quanto o sistema espera
  lote: Pick<Lote, 'produto' | 'numero' | 'validade'>;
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
