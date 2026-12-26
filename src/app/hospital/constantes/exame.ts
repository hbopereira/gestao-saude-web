import { StatusExame } from '../model/exame';

export const STATUS_EXAME: Record<StatusExame, { descricao: string; classe: string }> = {
  PEDIDO: { descricao: 'A fazer', classe: 'text-bg-warning' },
  FEITO: { descricao: 'Esperando resultado', classe: 'text-bg-info' },
  PRONTO: { descricao: 'Pronto', classe: 'text-bg-success' },
  CANCELADO: { descricao: 'Cancelado', classe: 'text-bg-secondary' },
  ANULADO: { descricao: 'Resultado anulado', classe: 'text-bg-secondary' },
};
