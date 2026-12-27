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
}
