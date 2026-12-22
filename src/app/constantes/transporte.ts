// Mesmos valores dos enums da API: TipoVeiculo, CategoriaCnh e StatusViagem
export const TIPOS_VEICULO = [
  { valor: 'CARRO', descricao: 'Carro' },
  { valor: 'VAN', descricao: 'Van' },
  { valor: 'MICRO_ONIBUS', descricao: 'Micro-ônibus' },
  { valor: 'ONIBUS', descricao: 'Ônibus' },
  { valor: 'AMBULANCIA', descricao: 'Ambulância' },
];

export const CATEGORIAS_CNH = ['B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

export const STATUS_VIAGEM = [
  { valor: 'AGENDADA', descricao: 'Agendada', classe: 'text-bg-primary' },
  { valor: 'EM_ANDAMENTO', descricao: 'Em viagem', classe: 'text-bg-warning' },
  { valor: 'CONCLUIDA', descricao: 'Concluída', classe: 'text-bg-success' },
  { valor: 'CANCELADA', descricao: 'Cancelada', classe: 'text-bg-secondary' },
];
