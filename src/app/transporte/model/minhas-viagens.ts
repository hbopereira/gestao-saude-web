export type Etapa = 'saida' | 'destino' | 'volta';

// O que o motorista vê de cada viagem dele
export interface ViagemMotorista {
  id: number;
  destino: string;
  saidaPrevista: string;
  retornoPrevisto: string;
  status: string;
  veiculo: string;
  placa: string;
  passageiros: number;
  observacao: string | null;
  saidaEm: string | null;
  chegouDestinoEm: string | null;
  retornoEm: string | null;
  pessoas: { nome: string; localPartida: string; destino: string; acompanhante: boolean }[];
}

// Onde o celular estava, há quantos segundos. precisao em metros e velocidade em km/h
export interface PosicaoCelular {
  latitude: number;
  longitude: number;
  precisao: number;
  velocidade: number | null;
  haSegundos: number;
}

// O que o motorista registrou e o transporte ainda não viu
export interface AvisoViagem {
  id: number;
  momento: 'DESTINO' | 'VOLTA';
  quando: string;
  viagemId: number;
  motorista: string;
  destino: string;
  veiculo: string;
  placa: string;
}
