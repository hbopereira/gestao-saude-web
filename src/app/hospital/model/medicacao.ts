export type ViaMedicacao = 'ORAL' | 'INTRAVENOSA' | 'INTRAMUSCULAR' | 'SUBCUTANEA' | 'INALATORIA' | 'OUTRA';

export type StatusMedicacao = 'PENDENTE' | 'APLICADA' | 'NAO_APLICADA' | 'SUSPENSA';

// Saldo só do que não venceu no estoque do hospital
export interface Medicamento {
  id: number;
  nome: string;
  saldo: number;
  controlado: boolean;
}

export interface Prescricao {
  produtoId: number;
  // Só para mostrar na lista; a API usa o produto
  medicamento: string;
  dose: string;
  via: ViaMedicacao;
}

// O que a janela de aplicação precisa saber
export interface ParaAplicar {
  id: number;
  // No internado, o leito
  senha: string;
  pacienteNome: string;
  alergias: string | null;
  medicamento: string;
  dose: string;
  via: ViaMedicacao;
  // O id é da prescrição, e a dose é criada na hora
  sePrecisar?: boolean;
}

export interface Medicacao {
  id: number;
  atendimentoId: number;
  senha: string;
  pacienteNome: string;
  alergias: string | null;
  medicamento: string;
  dose: string;
  via: ViaMedicacao;
  status: StatusMedicacao;
  prescritoEm: string;
  prescritoPor: string;
  concluidoEm: string | null;
  concluidoPor: string | null;
  motivo: string | null;
  quantidade: number | null;
  lote: string | null;
  // Só do internado
  previstoPara?: string | null;
}

export interface LoteDisponivel {
  id: number;
  numero: string;
  validade: string;
  quantidade: number;
}
