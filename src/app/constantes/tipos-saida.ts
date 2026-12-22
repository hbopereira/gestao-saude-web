// Mesmos valores do enum TipoSaida da API
export const TIPOS_SAIDA = [
  { valor: 'DISPENSACAO', descricao: 'Dispensação' },
  { valor: 'CONSUMO', descricao: 'Consumo da unidade' },
  { valor: 'PERDA', descricao: 'Perda' },
  { valor: 'VENCIMENTO', descricao: 'Vencimento' },
  { valor: 'AJUSTE', descricao: 'Ajuste para menos' },
];

// Dispensação tem tela própria, com paciente e receita
export const TIPOS_SAIDA_MANUAL = TIPOS_SAIDA.filter((t) => t.valor !== 'DISPENSACAO');

// A API exige o motivo nestes tipos
export const TIPOS_SAIDA_COM_MOTIVO = ['PERDA', 'AJUSTE'];

// Lote vencido só pode sair como descarte
export const TIPOS_SAIDA_ACEITAM_VENCIDO = ['VENCIMENTO', 'PERDA'];
