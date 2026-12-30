import { Alta } from './alta';
import { MedicamentoPapel, Prescricao } from './medicacao';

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

// EVASAO só na saída de quem está internado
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
  medicoId: number | null;
  medicoNome: string | null;
  chamadoEm: string | null;
  // Sem os cancelados
  exames: number;
  examesProntos: number;
  // Só de quem espera a transferência
  ambulancia: SituacaoAmbulancia | null;
  // O médico atende na folha e a ficha ainda não foi digitada
  noPapel: boolean;
}

export interface SenhaGerada {
  id: number;
  senha: string;
  // Senha anterior do paciente, atendida no papel, que ainda não foi digitada
  fichaPendente: string | null;
}

export interface ResumoAtendimentos {
  aguardandoClassificacao: number;
  aguardandoMedico: number;
  emAtendimento: number;
  emObservacao: number;
  aguardandoAmbulancia: number;
  // Não entram nos totais de espera
  noPapel: number;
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

// Só da ficha do pronto-atendimento. acidenteTrabalho nulo: não foi perguntado
export interface DadosTriagem {
  peso: number | null;
  acidenteTrabalho: boolean | null;
}

export interface Classificacao extends Sinais, DadosTriagem {
  queixa: string;
  risco: Risco | null;
  alergias: string | null;
  // Só ao copiar da folha: a hora que está nela
  classificadoEm?: string | null;
}

// O número da declaração pode ficar para depois
export interface Obito {
  em: string;
  declaracao: string;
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
  obito: Obito;
}

// O que sai preenchido na ficha de papel
export interface FichaImpressa extends Sinais, DadosTriagem {
  senha: string;
  chegadaEm: string;
  nome: string;
  cns: string | null;
  dataNascimento: string;
  nomeMae: string | null;
  endereco: string | null;
  telefone: string | null;
  municipio: string | null;
  uf: string | null;
  queixa: string;
  alergias: string | null;
  // Nulo na ficha impressa pela recepção
  risco: Risco | null;
  classificadoPor: string | null;
}

export interface Medico {
  id: number;
  nome: string;
  registroConselho: string | null;
}

// O que a enfermagem copia da ficha que o médico preencheu à mão
export interface AtendidoPapel {
  medicoId: number | null;
  atendidoEm: string;
  avaliacao: string | null;
  diagnostico: string;
  cid: string | null;
  conduta: Conduta | null;
  transferencia: Transferencia | null;
  // Quando os sinais ainda não tinham sido digitados
  classificacao: Classificacao | null;
  medicamentos: MedicamentoPapel[];
}

export interface FichaAtendimento extends Sinais, DadosTriagem {
  id: number;
  senha: string;
  status: StatusAtendimento;
  chegadaEm: string;
  queixa: string;
  risco: Risco | null;
  paciente: {
    nome: string;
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
  classificadoEm: string | null;
}

// O que as listas de atendimentos passados têm em comum, e que a tela que abre cada um usa
export interface AtendimentoPassado {
  id: number;
  status: StatusAtendimento;
  conduta: Conduta | null;
  destino: string | null;
  chegadaEm: string;
  encerradoEm: string | null;
  queixa: string;
  motivoDesistencia?: string | null;
  medico: string | null;
  // Só quando o médico atendeu no papel
  digitadoPor: string | null;
  comReceita: boolean;
  // Só de quem esteve internado
  internacaoId: number | null;
}

// Atendido no papel e já copiado para o sistema
export interface FichaDigitada extends AtendimentoPassado {
  pacienteNome: string;
  // Nulo nas fichas de antes de a data ser guardada
  digitadoEm: string | null;
}

// Um atendimento já encerrado de um paciente, de qualquer data
export interface AtendimentoAnterior extends AtendimentoPassado {
  diagnostico: string | null;
  // Sem os cancelados
  exames: number;
  // Anexados aos exames
  arquivos: number;
}

export interface EventoHistorico {
  tipo: 'ATENDIMENTO' | 'MEDICACAO' | 'EXAME' | 'DISPENSACAO' | 'VIAGEM';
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
  paciente: { nome: string };
  usuario: { nome: string };
  acessadoEm: string;
}
