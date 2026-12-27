import { Relatorio } from '../../../../model/relatorio';
import { formatarCnpj } from '../../../../util/validacoes';
import { PedidoCompra } from '../../../model/pedido-compra';
import { nomeProduto } from '../../../util/produto';

// Item sem valor informado conta como zero
export function totalItens(itens: { quantidade: number | null; valorUnitario: number | null }[]): number {
  return itens.reduce((soma, i) => soma + (i.quantidade ?? 0) * (i.valorUnitario ?? 0), 0);
}

// Pedido impresso, para mandar ao fornecedor
export function folhaDoPedido(pedido: PedidoCompra): Relatorio {
  const valorTotal = (i: { quantidade: number; valorUnitario: number | null }) =>
    i.valorUnitario === null ? null : i.quantidade * i.valorUnitario;
  const data = (iso: string) => iso.substring(0, 10).split('-').reverse().join('/');
  return {
    titulo: `Pedido de compra nº ${pedido.id}`,
    filtros: [
      `Fornecedor: ${pedido.fornecedor.razaoSocial} - CNPJ ${formatarCnpj(pedido.fornecedor.cnpj)}`,
      `Entregar em: ${pedido.unidadeSaude.nome}${pedido.unidadeSaude.endereco ? ' - ' + pedido.unidadeSaude.endereco : ''}`,
      `Pedido em ${data(pedido.dataPedido)} por ${pedido.usuario.nome}`,
      ...(pedido.previsaoEntrega ? [`Entrega prevista: ${data(pedido.previsaoEntrega)}`] : []),
      ...(pedido.observacao ? [`Observação: ${pedido.observacao}`] : []),
    ],
    colunas: [
      { titulo: 'Produto', tipo: 'TEXTO' }, { titulo: 'Quantidade', tipo: 'NUMERO' },
      { titulo: 'Valor unitário', tipo: 'VALOR' }, { titulo: 'Valor total', tipo: 'VALOR' },
    ],
    linhas: pedido.itens.map((i) => [nomeProduto(i.produto), i.quantidade, i.valorUnitario, valorTotal(i)]),
    totais: totalItens(pedido.itens) ? ['Total dos itens com valor', null, null, totalItens(pedido.itens)] : null,
  };
}
