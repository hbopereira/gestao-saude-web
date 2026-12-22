export interface PendenciaBnafar {
  cadastro: 'UNIDADE' | 'PRODUTO' | 'LOTE';
  id: number;
  descricao: string;
  faltando: string[];
}

export interface ConferenciaBnafar {
  data: string;
  codigoIbge: string;
  lotesProntos: number;
  lotesPendentes: number;
  pendencias: PendenciaBnafar[];
}

// Só o que a tela preenche; nulo mantém o que o lote já tem
export interface DadosLote {
  valorUnitario: number | null;
  cnpjFabricante: string | null;
}
