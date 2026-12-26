export type StatusExame = 'PEDIDO' | 'FEITO' | 'PRONTO' | 'CANCELADO' | 'ANULADO';

export interface Exame {
  id: number;
  atendimentoId: number;
  senha: string;
  pacienteNome: string;
  // Só de quem está internado
  setor: string | null;
  leito: string | null;
  nome: string;
  motivo: string | null;
  urgente: boolean;
  status: StatusExame;
  pedidoEm: string;
  pedidoPor: string;
  feitoEm: string | null;
  prontoEm: string | null;
  resultado: string | null;
  resultadoPorId: number | null;
  resultadoPor: string | null;
  // Do cancelamento ou da anulação
  motivoEncerrado: string | null;
  // Quantos arquivos valem
  anexos: number;
}

export interface AnexoExame {
  id: number;
  nome: string;
  // Em bytes
  tamanho: number;
  enviadoEm: string;
  enviadoPorId: number;
  enviadoPor: string;
  anuladoEm: string | null;
  motivoAnulacao: string | null;
}

export interface PedidoExame {
  atendimentoId: number;
  exames: string[];
  motivo: string | null;
  urgente: boolean;
}

// Cadastro, nas configurações
export interface TipoExame {
  id?: number;
  versao?: number;
  nome: string;
  ativo?: boolean;
}
