export interface Veiculo {
  id?: number;
  placa: string;
  modelo: string;
  tipo: string;
  // Lugares para passageiros, sem contar o motorista
  capacidade: number | null;
  ativo?: boolean;
}

export interface Motorista {
  id?: number;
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
  veiculo: Veiculo;
  motorista: { id: number; nome: string; telefone: string | null };
  destino: string;
  saidaPrevista: string;
  retornoPrevisto: string;
  passageiros: number;
  observacao: string | null;
  status: string;
  saidaEm: string | null;
  kmSaida: number | null;
  retornoEm: string | null;
  kmRetorno: number | null;
  motivoCancelamento: string | null;
  usuario: { id: number; nome: string };
}

export interface PessoaViagem {
  nome: string;
  localPartida: string;
  // Instituição aonde esta pessoa vai
  destino: string;
  acompanhante: boolean;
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
}

export interface FiltroViagem {
  inicio: string;
  fim: string;
  emAberto: boolean;
  veiculoId: number | null;
}
