import { TotalPainel } from '../../../../model/painel';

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
