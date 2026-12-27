import { StatusInventario } from '../model/inventario';

export const STATUS_INVENTARIO: { valor: StatusInventario; descricao: string; classe: string }[] = [
  { valor: 'ABERTO', descricao: 'Em contagem', classe: 'text-bg-warning' },
  { valor: 'CONCLUIDO', descricao: 'Concluído', classe: 'text-bg-success' },
  { valor: 'CANCELADO', descricao: 'Cancelado', classe: 'text-bg-secondary' },
];
