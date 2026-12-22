export interface TotalPainel {
  nome: string;
  quantidade: number;
}

export interface PainelFarmacia {
  indicadores: {
    produtosAtivos: number;
    unidadesAtivas: number;
    lotesComSaldo: number;
    lotesVencidos: number;
    lotesAVencer: number;
    produtosAbaixoMinimo: number;
  };
  movimentacaoMensal: { mes: string; entradas: number; saidas: number }[];
  saidasPorTipo: TotalPainel[];
  estoquePorUnidade: TotalPainel[];
  maisDispensados: TotalPainel[];
  abaixoDoMinimo: { id: number; produto: string; saldo: number; estoqueMinimo: number }[];
  proximosVencimentos: { id: number; produto: string; unidade: string; numero: string; validade: string; quantidade: number }[];
}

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
  viagensPorMes: { nome: string; quantidade: number }[];
  viagensPorVeiculo: { nome: string; quantidade: number }[];
  cnhsVencendo: { id: number; motorista: string; validade: string }[];
}
