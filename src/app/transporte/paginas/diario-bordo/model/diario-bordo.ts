import { NovoAbastecimento } from '../../../model/minhas-viagens';

export interface LinhaDiario {
  id: number;
  saidaEm: string;
  chegouDestinoEm: string | null;
  retornoEm: string | null;
  motoristaId: number;
  motorista: string;
  destino: string;
  kmSaida: number | null;
  kmRetorno: number | null;
  pessoas: number;
  ocorrencia: string | null;
  // Diferença entre a volta anterior do veículo e esta saída. Negativo: algum km foi digitado errado
  kmSemRegistro: number | null;
  corrigidaEm: string | null;
  corrigidaPor: string | null;
}

export interface Abastecimento extends NovoAbastecimento {
  id: number;
  viagemId: number | null;
  quando: string;
  motoristaId: number;
  motorista: string;
}

export interface DiarioBordo {
  modelo: string;
  placa: string;
  viagens: LinhaDiario[];
  abastecimentos: Abastecimento[];
  totais: {
    viagens: number;
    pessoas: number;
    km: number;
    kmSemRegistro: number;
    viagensSemKm: number;
    litros: number;
    valor: number;
    kmPorLitro: number | null;
  };
}
