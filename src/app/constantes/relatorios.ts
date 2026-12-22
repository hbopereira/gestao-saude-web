export interface TipoRelatorio {
  valor: string;
  descricao: string;
  ajuda: string;
  // PERIODO: de/até; DIA: um dia só; VALIDADE: até uma data, que pode ser futura
  data: 'PERIODO' | 'DIA' | 'VALIDADE';
  exigeUnidade: boolean;
  produto: 'NAO' | 'OPCIONAL' | 'OBRIGATORIO';
  assinatura?: boolean;
}

// Mesmos valores do enum TipoRelatorio da API
export const RELATORIOS: TipoRelatorio[] = [
  { valor: 'ESTOQUE', descricao: 'Posição de estoque', data: 'DIA', exigeUnidade: false, produto: 'OPCIONAL',
    ajuda: 'Saldo de cada lote no fim do dia escolhido, com o valor.' },
  { valor: 'MOVIMENTACOES', descricao: 'Movimentações', data: 'PERIODO', exigeUnidade: false, produto: 'OPCIONAL',
    ajuda: 'Entradas, saídas, transferências e estornos, em ordem de data.' },
  { valor: 'CONSUMO', descricao: 'Consumo de produtos', data: 'PERIODO', exigeUnidade: false, produto: 'OPCIONAL',
    ajuda: 'Quanto saiu de cada produto e a média para cada 30 dias.' },
  { valor: 'VENCIMENTOS', descricao: 'Vencidos e a vencer', data: 'VALIDADE', exigeUnidade: false, produto: 'OPCIONAL',
    ajuda: 'Lotes com saldo que já venceram ou vencem até a data.' },
  { valor: 'LIVRO_CONTROLADOS', descricao: 'Livro de registro de controlados', data: 'PERIODO', exigeUnidade: true,
    produto: 'OBRIGATORIO', assinatura: true,
    ajuda: 'Registro de um medicamento controlado em uma unidade, com o estoque após cada movimento.' },
  { valor: 'BALANCO_CONTROLADOS', descricao: 'Balanço de controlados', data: 'PERIODO', exigeUnidade: true,
    produto: 'NAO', assinatura: true,
    ajuda: 'Estoque inicial, entradas, saídas, perdas e estoque final de cada controlado.' },
  { valor: 'NOTIFICACOES_A', descricao: 'Relação de notificações A', data: 'PERIODO', exigeUnidade: true,
    produto: 'NAO', assinatura: true,
    ajuda: 'Notificações de receita das listas A1, A2 e A3 atendidas no período.' },
];
