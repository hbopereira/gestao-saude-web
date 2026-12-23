import { formatDate } from '@angular/common';

import { Relatorio } from '../../../../model/relatorio';
import { PessoaViagem, Viagem } from '../../../model/transporte';
import { formatarPlaca } from '../../../../util/validacoes';

// Cada pessoa ocupa um lugar, e o acompanhante dela, outro
export function totalPessoas(pessoas: Pick<PessoaViagem, 'acompanhante'>[]): number {
  return pessoas.reduce((total, p) => total + (p.acompanhante ? 2 : 1), 0);
}

// Folha que o motorista leva na viagem
export function listaMotorista(v: Viagem, pessoas: PessoaViagem[]): Relatorio {
  const dataHora = (data: string) => formatDate(data, 'dd/MM/yyyy HH:mm', 'en-US');
  return {
    titulo: 'Lista de passageiros',
    filtros: [
      `Destino: ${v.destino}`,
      `Saída: ${dataHora(v.saidaPrevista)} | Retorno previsto: ${dataHora(v.retornoPrevisto)}`,
      `Veículo: ${v.veiculo.modelo} ${formatarPlaca(v.veiculo.placa)}`,
      `Motorista: ${v.motorista.nome}`,
      ...(v.observacao ? [`Observação: ${v.observacao}`] : []),
    ],
    colunas: [
      { titulo: 'Nº', tipo: 'NUMERO' }, { titulo: 'Nome', tipo: 'TEXTO' }, { titulo: 'Local de partida', tipo: 'TEXTO' },
      { titulo: 'Vai para', tipo: 'TEXTO' }, { titulo: 'Acompanhante', tipo: 'TEXTO' }, { titulo: 'Pessoas', tipo: 'NUMERO' },
    ],
    linhas: pessoas.map((p, i) => [i + 1, p.nome, p.localPartida, p.destino, p.acompanhante ? 'Sim' : 'Não',
      p.acompanhante ? 2 : 1]),
    totais: ['', 'Total de pessoas', null, null, null, totalPessoas(pessoas)],
  };
}
