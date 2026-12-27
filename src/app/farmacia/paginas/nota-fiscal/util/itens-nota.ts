import { ProdutoResumo } from '../../../model/produto';

export interface ItemNota {
  produto: ProdutoResumo;
  numeroLote: string;
  validade: string;
  quantidade: number;
  valorUnitario: number;
  cnpjFabricante: string | null;
}

export function somaItens(itens: ItemNota[]): number {
  return itens.reduce((soma, i) => soma + i.quantidade * i.valorUnitario, 0);
}
