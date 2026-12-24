import { Alta } from './alta';
import { Prescricao } from './medicacao';

export type Risco = 'VERMELHO' | 'LARANJA' | 'AMARELO' | 'VERDE' | 'AZUL';

export type StatusAtendimento =
  | 'AGUARDANDO_CLASSIFICACAO'
  | 'AGUARDANDO_MEDICO'
  | 'EM_ATENDIMENTO'
  | 'EM_OBSERVACAO'
  | 'AGUARDANDO_AMBULANCIA'
  | 'INTERNADO'
  | 'FINALIZADO'
  | 'DESISTENCIA';

// EVASAO e OBITO só na saída de quem está internado
export type Conduta = 'ALTA' | 'MEDICACAO' | 'OBSERVACAO' | 'TRANSFERENCIA' | 'INTERNACAO' | 'EVASAO' | 'OBITO';

export interface Necessidades {
  destino: string;
  urgente: boolean;
  previstaPara: string | null;
  maca: boolean;
  oxigenio: boolean;
  enfermagem: boolean;
  acompanhante: boolean;
}

// Externa: SAMU ou ambulância de outra cidade, sem pedido ao transporte
export interface Transferencia extends Necessidades {
  externa: boolean;
}

export interface SituacaoAmbulancia {
  solicitadoEm: string;
  agendada: boolean;
  saiu: boolean;
  saidaPrevista: string | null;
  necessidades: Necessidades;
}

// Linha das listas; não traz dados clínicos
export interface ItemFila {
  id: number;
  senha: string;
  pacienteId: number;
  pacienteNome: string;
  status: StatusAtendimento;
  risco: Risco | null;
  queixa: string;
  chegadaEm: string;
  medicoNome: string | null;
  chamadoEm: string | null;
  // Só de quem espera a transferência
  ambulancia: SituacaoAmbulancia | null;
}

export interface ResumoAtendimentos {
  aguardandoClassificacao: number;
  aguardandoMedico: number;
  emAtendimento: number;
  emObservacao: number;
  aguardandoAmbulancia: number;
  encerradosHoje: number;
}

export interface Sinais {
  pressaoSistolica: number | null;
  pressaoDiastolica: number | null;
  batimentos: number | null;
  respiracao: number | null;
  temperatura: number | null;
  saturacao: number | null;
  glicemia: number | null;
}

export interface Classificacao extends Sinais {
  queixa: string;
  risco: Risco | null;
  alergias: string | null;
}

export interface Consulta {
  avaliacao: string;
  diagnostico: string | null;
  cid: string | null;
  orientacoes: string | null;
  conduta: Conduta | null;
  medicacoes: Prescricao[];
  transferencia: Transferencia;
  alta: Alta;
}

export interface FichaAtendimento extends Sinais {
  id: number;
  senha: string;
  status: StatusAtendimento;
  chegadaEm: string;
  queixa: string;
  risco: Risco | null;
  classificadoPor: { id: number; nome: string } | null;
  paciente: {
    id: number;
    nome: string;
    cpf: string | null;
    cns: string | null;
    dataNascimento: string;
    alergias: string | null;
  };
  avaliacao: string | null;
  diagnostico: string | null;
  cid: string | null;
  orientacoes: string | null;
  conduta: Conduta | null;
  transferenciaDestino: string | null;
  pedidoAmbulanciaId: number | null;
}

export interface EventoHistorico {
  tipo: 'ATENDIMENTO' | 'MEDICACAO' | 'DISPENSACAO' | 'VIAGEM';
  data: string;
  titulo: string;
  detalhe: string | null;
}

export interface PrazoRisco {
  risco: Risco;
  minutos: number;
}

export interface ChamadaTv {
  id: number;
  senha: string;
  nome: string;
  destino: string;
  chamadoEm: string;
}

export interface AcessoFicha {
  id: number;
  paciente: { id: number; nome: string };
  usuario: { id: number; nome: string };
  acessadoEm: string;
}
