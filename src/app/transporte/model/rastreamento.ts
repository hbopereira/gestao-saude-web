// Uma viagem em andamento. Sem posição enquanto o celular não enviar a primeira
export interface VeiculoNoMapa {
  viagemId: number;
  modelo: string;
  placa: string;
  motorista: string;
  telefone: string | null;
  destino: string;
  passageiros: number;
  saidaEm: string;
  retornoPrevisto: string;
  chegouDestinoEm: string | null;
  pedidoHospital: boolean;
  // semSinalHa: segundos, contados pela API
  posicao: { latitude: number; longitude: number; velocidade: number | null; semSinalHa: number } | null;
}

export interface PontoCaminho {
  id: number;
  latitude: number;
  longitude: number;
  registradaEm: string;
}

export interface CelularMotorista {
  codigo: string;
  // Segundos desde o último envio; nulo se o celular nunca enviou
  semContatoHa: number | null;
}
