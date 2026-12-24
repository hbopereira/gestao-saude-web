export type Risco = 'VERMELHO' | 'LARANJA' | 'AMARELO' | 'VERDE' | 'AZUL';

export type StatusAtendimento =
  | 'AGUARDANDO_CLASSIFICACAO'
  | 'AGUARDANDO_MEDICO'
  | 'EM_ATENDIMENTO'
  | 'EM_OBSERVACAO'
  | 'FINALIZADO'
  | 'DESISTENCIA';

export type Conduta = 'ALTA' | 'MEDICACAO' | 'OBSERVACAO' | 'TRANSFERENCIA';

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
}

export interface ResumoAtendimentos {
  aguardandoClassificacao: number;
  aguardandoMedico: number;
  emAtendimento: number;
  emObservacao: number;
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
}

export interface EventoHistorico {
  tipo: 'ATENDIMENTO' | 'DISPENSACAO';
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
