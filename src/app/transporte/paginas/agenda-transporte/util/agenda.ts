import { Relatorio } from '../../../../model/relatorio';
import { EventoCalendario } from '../../../../templates/calendario/calendario.component';
import { formatarPlaca, hoje } from '../../../../util/validacoes';
import { STATUS_VIAGEM } from '../../../constantes/transporte';
import { VeiculoResumo, Viagem } from '../../../model/transporte';
import { Ocupacao, atraso, diaNaAgenda, resumirOcupacao } from '../../viagem/util/ocupacao';

// Um carro no dia escolhido
export interface LinhaAgenda {
  veiculo: VeiculoResumo;
  viagens: Viagem[];
  ocupacao: Ocupacao | null;
  // Ocupa o carro neste dia, mas aparece em outro
  deOutroDia: Viagem | null;
}

export function saiEm(v: Viagem, dia: string): boolean {
  return v.saidaPrevista.startsWith(dia);
}

export function eventosDaAgenda(viagens: Viagem[]): EventoCalendario[] {
  return viagens.map((v) => ({
    id: v.id,
    inicio: diaNaAgenda(v),
    fim: diaNaAgenda(v),
    texto: `${saiEm(v, diaNaAgenda(v)) ? v.saidaPrevista.substring(11, 16) : 'Volta ' + v.retornoPrevisto.substring(11, 16)} ${v.veiculo.modelo}: ${v.destino}`,
    classe: atraso(v) ? 'text-bg-danger' : STATUS_VIAGEM.find((s) => s.valor === v.status)?.classe ?? '',
  }));
}

// Os carros da página, mais, na primeira, algum inativado depois de ter viajado neste dia
export function linhasDoDia(dia: string, daPagina: VeiculoResumo[], viagens: Viagem[], primeiraPagina: boolean): LinhaAgenda[] {
  const doDia = viagens.filter((v) => diaNaAgenda(v) === dia);
  // Ocupam o carro neste dia, mas aparecem em outro: não entram na lista, e ele não pode parecer livre
  const deOutroDia = viagens.filter((v) => (v.status === 'AGENDADA' || v.status === 'EM_ANDAMENTO') && diaNaAgenda(v) !== dia
    && v.saidaPrevista.substring(0, 10) <= dia && ultimoDia(v) >= dia);
  const veiculos = new Map(daPagina.map((v) => [v.id, v]));
  if (primeiraPagina) {
    doDia.filter((v) => !v.veiculo.ativo && !veiculos.has(v.veiculo.id)).forEach((v) => veiculos.set(v.veiculo.id, v.veiculo));
  }
  return [...veiculos.values()].map((veiculo) => {
    const dele = doDia.filter((v) => v.veiculo.id === veiculo.id);
    const outras = deOutroDia.filter((v) => v.veiculo.id === veiculo.id);
    return { veiculo, viagens: dele, ocupacao: resumirOcupacao([...outras, ...dele]), deOutroDia: outras[0] ?? null };
  });
}

export function folhaDoDia(dia: string, viagens: Viagem[]): Relatorio {
  return {
    titulo: `Agenda de viagens de ${dia.split('-').reverse().join('/')}`,
    filtros: [],
    colunas: [
      { titulo: 'Saída', tipo: 'DATA_HORA' }, { titulo: 'Retorno previsto', tipo: 'DATA_HORA' },
      { titulo: 'Destino', tipo: 'TEXTO' }, { titulo: 'Veículo', tipo: 'TEXTO' },
      { titulo: 'Motorista', tipo: 'TEXTO' }, { titulo: 'Passageiros', tipo: 'NUMERO' },
      { titulo: 'Observação', tipo: 'TEXTO' },
    ],
    linhas: [...viagens].sort((a, b) => a.saidaPrevista.localeCompare(b.saidaPrevista)).map((v) => [v.saidaPrevista, v.retornoPrevisto, v.destino,
      `${v.veiculo.modelo} ${formatarPlaca(v.veiculo.placa)}`, v.motorista.nome, v.passageiros, v.observacao]),
    totais: null,
  };
}

// A que atrasou e não voltou ocupa o carro até hoje
function ultimoDia(v: Viagem): string {
  const previsto = v.retornoPrevisto.substring(0, 10);
  const dia = hoje();
  return v.status === 'EM_ANDAMENTO' && previsto < dia ? dia : previsto;
}
