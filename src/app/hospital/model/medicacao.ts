export type ViaMedicacao = 'ORAL' | 'INTRAVENOSA' | 'INTRAMUSCULAR' | 'SUBCUTANEA' | 'INALATORIA' | 'OUTRA';

export type StatusMedicacao = 'PENDENTE' | 'APLICADA' | 'NAO_APLICADA' | 'SUSPENSA' | 'DESFEITA';

// Saldo só do que não venceu, onde a enfermagem tira
export interface Medicamento {
  id: number;
  nome: string;
  saldo: number;
  // Nulo quando o hospital não tem farmácia satélite, porque o saldo já é o dela
  naPrincipal?: number | null;
  controlado: boolean;
}

export interface Prescricao {
  produtoId: number;
  // Só para mostrar na lista; a API usa o produto
  medicamento: string;
  dose: string;
  via: ViaMedicacao;
}

// De qual lote saiu. Quantidade zero, sem lote: frasco que já estava aberto
export interface SaidaLote {
  loteId: number | null;
  quantidade: number;
}

// Copiado da folha: o que o médico escreveu e o lote usado
export interface MedicamentoPapel extends Prescricao, SaidaLote {
  // Só para mostrar na lista
  lote: string;
}

// De quem é a consulta de saldo: a dose, a prescrição do internado (sePrecisar) ou só o produto
export interface AlvoMedicacao {
  id?: number;
  sePrecisar?: boolean;
  produtoId?: number;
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
  // De qual estoque saiu
  localEstoque?: string | null;
  // Só do internado
  previstoPara?: string | null;
  // Lançada como aplicada por engano; o motivo é de quem desfez
  desfeitaEm?: string | null;
  desfeitaPor?: string | null;
  podeDesfazer?: boolean;
}

export interface LocalMedicacao {
  id: number;
  nome: string;
  saldo: number;
  // Falso na farmácia principal, que só abastece os outros
  aplica: boolean;
  padrao: boolean;
}

export interface LoteDisponivel {
  id: number;
  numero: string;
  validade: string;
  quantidade: number;
}
