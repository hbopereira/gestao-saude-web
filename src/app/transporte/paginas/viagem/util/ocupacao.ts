import { Viagem } from '../../../model/transporte';
import { agora } from '../../../../util/validacoes';

export interface Horario {
  inicio: string;
  fim: string;
  // Sem viagem, é um intervalo livre entre duas
  viagem: Viagem | null;
}

export interface Ocupacao {
  livreApos: string;
  saidaAtrasada: boolean;
  chegadaAtrasada: boolean;
  horarios: Horario[];
}

// O atraso não fica gravado: vale a hora atual, e some quando a saída ou a chegada é registrada
export function saidaAtrasada(v: Viagem): boolean {
  return v.status === 'AGENDADA' && v.saidaPrevista.substring(0, 16) < agora();
}

export function chegadaAtrasada(v: Viagem): boolean {
  return v.status === 'EM_ANDAMENTO' && v.retornoPrevisto.substring(0, 16) < agora();
}

export function atraso(v: Viagem): string {
  return saidaAtrasada(v) ? 'Saída atrasada' : chegadaAtrasada(v) ? 'Chegada atrasada' : '';
}

// A viagem aparece em um dia só: o da saída enquanto está agendada, e o da volta depois que saiu
export function diaNaAgenda(v: Viagem): string {
  return (v.status === 'AGENDADA' ? v.saidaPrevista : v.retornoPrevisto).substring(0, 10);
}

// Resume as viagens abertas de um veículo: até quando está ocupado e os intervalos livres entre elas
export function resumirOcupacao(viagens: Viagem[]): Ocupacao | null {
  const abertas = viagens.filter((v) => v.status === 'AGENDADA' || v.status === 'EM_ANDAMENTO')
    .sort((a, b) => a.saidaPrevista.localeCompare(b.saidaPrevista));
  if (!abertas.length) {
    return null;
  }
  const semChegada = abertas.some(chegadaAtrasada);
  const horarios: Horario[] = [];
  let livreApos = '';
  for (const viagem of abertas) {
    // Intervalo que já passou não serve mais, e o carro atrasado ainda não voltou
    if (livreApos && livreApos < viagem.saidaPrevista && viagem.saidaPrevista.substring(0, 16) > agora() && !semChegada) {
      horarios.push({ inicio: livreApos, fim: viagem.saidaPrevista, viagem: null });
    }
    horarios.push({ inicio: viagem.saidaPrevista, fim: viagem.retornoPrevisto, viagem });
    livreApos = viagem.retornoPrevisto > livreApos ? viagem.retornoPrevisto : livreApos;
  }
  return { livreApos, saidaAtrasada: abertas.some(saidaAtrasada), chegadaAtrasada: semChegada, horarios };
}
