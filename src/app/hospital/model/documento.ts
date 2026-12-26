export type TipoDocumento = 'ATESTADO' | 'COMPARECIMENTO' | 'ENCAMINHAMENTO';

export interface ItemDocumento {
  id: number;
  tipo: TipoDocumento;
  emitidoEm: string;
  emissorId: number;
  emissor: string;
  dias: number | null;
  especialidade: string | null;
  anuladoEm: string | null;
  motivoAnulacao: string | null;
}

export interface Atestado {
  atendimentoId: number;
  dias: number;
  inicio: string;
  // Nulo quando o paciente não autorizou
  cid: string | null;
  observacao: string | null;
}

export interface Encaminhamento {
  atendimentoId: number;
  especialidade: string;
  motivo: string;
  observacao: string | null;
}

export interface Comparecimento {
  atendimentoId: number;
  entrada: string;
  saida: string;
}

// O que sai no papel
export interface DocumentoImpresso {
  tipo: TipoDocumento;
  paciente: string;
  cpf: string | null;
  nascimento: string;
  emitidoEm: string;
  emissor: string;
  registroEmissor: string | null;
  dias: number | null;
  inicio: string | null;
  cid: string | null;
  entrada: string | null;
  saida: string | null;
  especialidade: string | null;
  motivo: string | null;
  observacao: string | null;
}
