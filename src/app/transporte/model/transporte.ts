export interface Veiculo {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  placa: string;
  modelo: string;
  tipo: string;
  // Lugares para passageiros, sem contar o motorista
  capacidade: number | null;
  ativo?: boolean;
}

// O que as outras telas mostram do veículo
export interface VeiculoResumo {
  id: number;
  placa: string;
  modelo: string;
  tipo: string;
  capacidade: number;
  ativo: boolean;
}

export interface MotoristaResumo {
  id: number;
  nome: string;
}

export interface Motorista {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  nome: string;
  cpf: string;
  telefone: string | null;
  cnh: string;
  categoriaCnh: string;
  validadeCnh: string;
  ativo?: boolean;
}

export interface Viagem {
  id: number;
  veiculo: VeiculoResumo;
  motorista: MotoristaResumo;
  destino: string;
  saidaPrevista: string;
  retornoPrevisto: string;
  passageiros: number;
  observacao: string | null;
  status: string;
  saidaEm: string | null;
  kmSaida: number | null;
  chegouDestinoEm: string | null;
  retornoEm: string | null;
  kmRetorno: number | null;
  ocorrencia: string | null;
  motivoCancelamento: string | null;
}

// Sem a chegada ao destino ou a volta, ela é desfeita. Km nulo fica como está
export interface CorrecaoViagem {
  saidaEm: string;
  chegouDestinoEm: string | null;
  retornoEm: string | null;
  kmSaida: number | null;
  kmRetorno: number | null;
  ocorrencia: string;
}

export interface PessoaViagem {
  nome: string;
  localPartida: string;
  // Instituição aonde esta pessoa vai
  destino: string;
  acompanhante: boolean;
  // Só de quem foi escolhido no cadastro de pacientes
  pacienteId?: number | null;
}

export interface PacienteCadastro {
  id: number;
  nome: string;
  dataNascimento: string;
}

// Transferência pedida pelo hospital. Cancelado só aparece enquanto a viagem continua marcada
export interface PedidoAmbulancia {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  destino: string;
  urgente: boolean;
  previstaPara: string | null;
  maca: boolean;
  oxigenio: boolean;
  enfermagem: boolean;
  acompanhante: boolean;
  solicitadoEm: string;
  viagemId: number | null;
  canceladoEm: string | null;
}

// O que a agenda mostra de cada pessoa
export interface PassageiroViagem {
  viagemId: number;
  nome: string;
  acompanhante: boolean;
}

export interface NovaViagem {
  veiculoId: number;
  motoristaId: number;
  destino: string;
  saidaPrevista: string;
  retornoPrevisto: string;
  passageiros: number;
  observacao: string | null;
  // Com nomes, a API calcula o total e ignora o campo passageiros
  pessoas: PessoaViagem[];
  // O pedido do hospital que a viagem atende
  pedidoId?: number;
}

export interface FiltroViagem {
  inicio: string;
  fim: string;
  emAberto: boolean;
  veiculoId: number | null;
}
