import { Veiculo, Viagem } from '../../model/transporte';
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
  saidaAtrasada: boolean;
  chegadaAtrasada: boolean;
  temIntervalo: boolean;
  horarios: Horario[];
}

export interface VeiculoOcupado {
  veiculo: Veiculo;
  ocupacao: Ocupacao;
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
  return {
    total: abertas.length, livreApos, saidaAtrasada: abertas.some(saidaAtrasada), chegadaAtrasada: semChegada,
    temIntervalo: horarios.some((h) => !h.viagem), horarios,
  };
}

// Um resumo por veículo: primeiro os atrasados, depois os que saem mais cedo
export function resumirPorVeiculo(viagens: Viagem[]): VeiculoOcupado[] {
  const veiculos = new Map(viagens.map((v) => [v.veiculo.id, v.veiculo]));
  const ordem = ({ ocupacao: o }: VeiculoOcupado) =>
    (o.chegadaAtrasada ? '0' : o.saidaAtrasada ? '1' : '2') + o.horarios[0].inicio;
  return [...veiculos.values()]
    .map((veiculo) => ({ veiculo, ocupacao: resumirOcupacao(viagens.filter((v) => v.veiculo.id === veiculo.id)) }))
    .filter((item): item is VeiculoOcupado => !!item.ocupacao)
    .sort((a, b) => ordem(a).localeCompare(ordem(b)));
}
