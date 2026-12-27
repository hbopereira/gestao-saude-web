// Mesmos valores do enum StatusPedidoCompra da API
export const STATUS_PEDIDO_COMPRA = [
  { valor: 'PENDENTE', descricao: 'Aguardando', classe: 'text-bg-warning' },
  { valor: 'PARCIAL', descricao: 'Recebido em parte', classe: 'text-bg-info' },
  { valor: 'RECEBIDO', descricao: 'Recebido', classe: 'text-bg-success' },
  { valor: 'ENCERRADO', descricao: 'Encerrado com falta', classe: 'text-bg-secondary' },
  { valor: 'CANCELADO', descricao: 'Cancelado', classe: 'text-bg-secondary' },
];
