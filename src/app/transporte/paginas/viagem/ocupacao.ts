import { Viagem } from '../../model/transporte';
import { agora } from '../../../util/validacoes';

export interface Horario {
  inicio: string;
  fim: string;
  // Sem viagem, é um intervalo livre entre duas
  viagem: Viagem | null;
}

export interface Ocupacao {
  total: number;
  livreApos: string;
  atrasada: boolean;
  temIntervalo: boolean;
  horarios: Horario[];
}

export function viagemAtrasada(v: Viagem): boolean {
  return v.status === 'EM_ANDAMENTO' && v.retornoPrevisto.substring(0, 16) < agora();
}

// Resume as viagens abertas de um veículo: até quando está ocupado e os intervalos livres entre elas
export function resumirOcupacao(viagens: Viagem[]): Ocupacao | null {
  const abertas = viagens.filter((v) => v.status === 'AGENDADA' || v.status === 'EM_ANDAMENTO')
    .sort((a, b) => a.saidaPrevista.localeCompare(b.saidaPrevista));
  if (!abertas.length) {
    return null;
  }
  const atrasada = abertas.some(viagemAtrasada);
  const horarios: Horario[] = [];
  let livreApos = '';
  for (const viagem of abertas) {
    // Intervalo que já passou não serve mais, e o carro atrasado ainda não voltou
    if (livreApos && livreApos < viagem.saidaPrevista && viagem.saidaPrevista.substring(0, 16) > agora() && !atrasada) {
      horarios.push({ inicio: livreApos, fim: viagem.saidaPrevista, viagem: null });
    }
    horarios.push({ inicio: viagem.saidaPrevista, fim: viagem.retornoPrevisto, viagem });
    livreApos = viagem.retornoPrevisto > livreApos ? viagem.retornoPrevisto : livreApos;
  }
  return { total: abertas.length, livreApos, atrasada, temIntervalo: horarios.some((h) => !h.viagem), horarios };
}
