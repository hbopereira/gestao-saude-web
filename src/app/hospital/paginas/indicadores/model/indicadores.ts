import { TotalPainel } from '../../../../model/painel';
import { Risco } from '../../../model/atendimento';

export interface Indicadores {
  atendimentos: number;
  desistencias: number;
  ocupacao: number | null;
  diasInternado: number | null;
  altas: number;
  // Da chegada até o médico, em minutos
  espera: { risco: Risco; atendidos: number; esperaMedia: number; prazo: number; noPrazo: number }[];
  destinos: { destino: string; quantidade: number }[];
  // Média por dia, de MONDAY a SUNDAY
  chegadasPorDia: { dia: string; media: number }[];
  comCid: number;
  diagnosticos: TotalPainel[];
  medicamentos: TotalPainel[];
  internacoesPorMes: { mes: string; internacoes: number; saidas: number }[];
}
