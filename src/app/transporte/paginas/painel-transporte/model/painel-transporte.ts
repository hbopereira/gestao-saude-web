import { TotalPainel } from '../../../../model/painel';

export interface PainelTransporte {
  indicadores: {
    veiculosAtivos: number;
    motoristasAtivos: number;
    viagensHoje: number;
    emAndamento: number;
    passageirosNoMes: number;
    kmNoMes: number;
  };
  // Viagens concluídas; o nome é o mês, no formato aaaa-mm
  viagensPorMes: TotalPainel[];
  viagensPorVeiculo: TotalPainel[];
  cnhsVencendo: { id: number; motorista: string; validade: string }[];
}
