export type TipoLiquido =
  'BEBIDA' | 'SORO' | 'MEDICACAO' | 'SONDA' | 'SANGUE' | 'OUTRA_ENTRADA' | 'URINA' | 'VOMITO' | 'FEZES' | 'DRENO' | 'OUTRA_SAIDA';

export interface NovoLiquido {
  tipo: TipoLiquido;
  // Em ml
  quantidade: number;
  medidoEm: string;
  observacao: string | null;
}

export interface Liquido extends NovoLiquido {
  id: number;
  autorId: number;
  autor: string;
  anuladoEm: string | null;
  motivoAnulacao: string | null;
}

// O dia do hospital, de um plantão do dia até o próximo
export interface BalancoDia {
  dia: string;
  inicio: string;
  fim: string;
  entrou: number;
  saiu: number;
  saldo: number;
}
