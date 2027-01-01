import { TotalPainel } from '../../../../model/painel';

export interface PainelHospital {
  atendimentosPorMes: TotalPainel[];
  chegadasPorHora: TotalPainel[];
  atendimentosPorCor: TotalPainel[];
  examesPendentes: TotalPainel[];
}
