import { Component, model } from '@angular/core';
import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { MascaraDirective } from '../../../../../templates/mascara/mascara.directive';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { cnpjValido, hoje, inteiroPositivo, limparCnpj, preenchido } from '../../../../../util/validacoes';
import { PedidoCompraItem } from '../../../../model/pedido-compra';
import { ProdutoResumo } from '../../../../model/produto';
import { BuscaProdutos, nomeProduto } from '../../../../util/produto';
import { ItemNota, somaItens } from '../../util/itens-nota';

// Digitação dos produtos da nota e a tabela com os já adicionados
@Component({
  selector: 'app-itens-nota',
  imports: [
    BuscaSelectComponent, CurrencyPipe, DatePipe, FormsModule, MascaraDirective, NgFor, NgIf, TabelaCartoesDirective,
  ],
  templateUrl: './itens-nota.component.html',
})
export class ItensNotaComponent {
  itens = model.required<ItemNota[]>();

  produtos = new BuscaProdutos();
  nomeProduto = nomeProduto;
  somaItens = somaItens;
  hoje = hoje();
  item = this.itemVazio();
  // Produto posto pela tela, para o campo de busca mostrar o nome
  produtoDoPedido: ProdutoResumo | null = null;

  // Produto escolhido e ainda não adicionado: a tela avisa para a nota não ir sem ele
  get pendente(): boolean {
    return !!this.item.produtoId;
  }

  preencher(item: PedidoCompraItem, quantidade: number): void {
    this.produtos.guardar(item.produto);
    this.produtoDoPedido = item.produto;
    this.item = { ...this.itemVazio(), produtoId: item.produto.id, quantidade, valorUnitario: item.valorUnitario };
    document.getElementById('lote')?.focus();
  }

  cnpjComErro(): boolean {
    return preenchido(this.item.cnpjFabricante) && !cnpjValido(this.item.cnpjFabricante);
  }

  itemValido(): boolean {
    const i = this.item;
    return !!i.produtoId && preenchido(i.numeroLote) && i.validade >= this.hoje && inteiroPositivo(i.quantidade)
      && (i.valorUnitario ?? 0) > 0 && !this.cnpjComErro();
  }

  adicionar(): void {
    if (!this.itemValido()) {
      return;
    }
    const i = this.item;
    this.itens.set([...this.itens(), {
      produto: this.produtos.escolhido(i.produtoId!),
      numeroLote: i.numeroLote.trim().toUpperCase(),
      validade: i.validade,
      quantidade: i.quantidade!,
      valorUnitario: i.valorUnitario!,
      cnpjFabricante: limparCnpj(i.cnpjFabricante) || null,
    }]);
    this.item = this.itemVazio();
  }

  remover(item: ItemNota): void {
    this.itens.set(this.itens().filter((i) => i !== item));
  }

  private itemVazio() {
    return {
      produtoId: null as number | null, numeroLote: '', validade: '', quantidade: null as number | null,
      valorUnitario: null as number | null, cnpjFabricante: '',
    };
  }
}
