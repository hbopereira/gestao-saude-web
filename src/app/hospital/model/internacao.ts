import { ViaMedicacao } from './medicacao';

// Um leito do mapa. Sem internacaoId, está livre ou em limpeza
export interface ItemLeito {
  id: number;
  setor: string;
  nome: string;
  limpeza: boolean;
  internacaoId: number | null;
  pacienteNome: string | null;
  nascimento: string | null;
  internadaEm: string | null;
  medico: string | null;
  alerta: string | null;
  altaPrevista: string | null;
}

// Cadastro, nas configurações
export interface Leito {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  setor: string;
  nome: string;
  limpeza?: boolean;
  ativo?: boolean;
}

export interface ItemEspera {
  id: number;
  pacienteNome: string;
  nascimento: string;
  motivo: string;
  pedidaEm: string;
  medico: string;
}

export interface FichaInternacao {
  id: number;
  atendimentoId: number;
  status: 'AGUARDANDO_LEITO' | 'INTERNADO' | 'ENCERRADA' | 'CANCELADA';
  setor: string | null;
  leito: string | null;
  pacienteNome: string;
  nascimento: string;
  alergias: string | null;
  motivo: string;
  diagnostico: string | null;
  cid: string | null;
  queixa: string;
  pedidaEm: string;
  internadaEm: string | null;
  medico: string;
  cuidados: string | null;
  sinaisCadaHoras: number;
  proximosSinaisEm: string | null;
  // Os sinais fora do limite agora
  alerta: string | null;
  altaPrevista: string | null;
  transferenciaDestino: string | null;
  pedidoAmbulanciaId: number | null;
  // Ninguém definiu os limites para a idade: o sistema não avisa
  semLimites: boolean;
}

export interface Tarefa {
  tipo: 'MEDICACAO' | 'SINAIS';
  id: number;
  internacao: number;
  paciente: string;
  alergias: string | null;
  setor: string | null;
  leito: string | null;
  quando: string;
  medicamento: string | null;
  dose: string | null;
  via: ViaMedicacao | null;
}

export interface NovaPrescricao {
  produtoId: number;
  // Só para mostrar na lista; a API usa o produto
  medicamento: string;
  dose: string;
  via: ViaMedicacao;
  // Nulo = dose única. Em "se precisar", é o intervalo mínimo
  cadaHoras: number | null;
  seNecessario: boolean;
  condicao: string | null;
  primeiraEm: string | null;
}

export interface Prescricao extends NovaPrescricao {
  id: number;
  internacaoId: number;
  pacienteNome: string;
  alergias: string | null;
  leito: string | null;
  validaAte: string;
  prescritaEm: string;
  prescritaPor: string;
}

export interface Dia {
  evolucao: string;
  cuidados: string;
  sinaisCadaHoras: number;
  altaPrevista: string | null;
  prescricoes: NovaPrescricao[];
}

export interface Evolucao {
  id: number;
  texto: string | null;
  cuidados: string | null;
  sinaisCadaHoras: number;
  registradaEm: string;
  autorId: number;
  autor: string;
  anuladaEm: string | null;
  motivoAnulacao: string | null;
}

export interface Medicao {
  pressaoSistolica: number | null;
  pressaoDiastolica: number | null;
  batimentos: number | null;
  respiracao: number | null;
  temperatura: number | null;
  saturacao: number | null;
  glicemia: number | null;
  dor: number | null;
  anotacao: string | null;
}

export interface SinaisMedidos extends Medicao {
  id: number;
  medidoEm: string;
  autorId: number;
  autor: string;
  alterados: string | null;
  anuladoEm: string | null;
  motivoAnulacao: string | null;
}

export interface Plantao {
  // Nulo enquanto não foi passado
  id: number | null;
  inicio: string;
  fim: string;
  recado: string | null;
  passadoEm: string | null;
  passadoPorId: number | null;
  passadoPor: string | null;
  recebidoEm: string | null;
  recebidoPor: string | null;
}

export interface PacientePlantao {
  leito: string;
  paciente: string;
  diagnostico: string | null;
  alergias: string | null;
  situacao: 'ATENCAO' | 'PENDENTE' | 'NORMAL';
  // Uma informação por linha
  acontecimentos: string | null;
  fazer: string | null;
}

export interface ResumoPlantao {
  plantao: Plantao;
  pacientes: PacientePlantao[];
}

export interface LimiteSinal {
  id: number;
  faixa: 'ADULTO' | 'CRIANCA';
  sinal: string;
  minimo: number | null;
  maximo: number | null;
}
