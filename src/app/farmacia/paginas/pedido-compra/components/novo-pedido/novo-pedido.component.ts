import { Component, OnInit, inject, output } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje, inteiroPositivo, preenchido } from '../../../../../util/validacoes';
import { FornecedorResumo } from '../../../../model/fornecedor';
import { ItemPedido } from '../../../../model/pedido-compra';
import { UnidadeSaudeResumo } from '../../../../model/unidade-saude';
import { BuscaProdutos, nomeProduto } from '../../../../util/produto';
import { FornecedorService } from '../../../fornecedor/fornecedor.service';
import { UnidadeSaudeService } from '../../../unidade-saude/unidade-saude.service';
import { PedidoCompraService } from '../../pedido-compra.service';
import { totalItens } from '../../util/folha-pedido';

// Formulário do pedido, que pode começar com os itens escolhidos na sugestão de compra
@Component({
  selector: 'app-novo-pedido',
  imports: [BuscaSelectComponent, CurrencyPipe, FormsModule, NgFor, NgIf, RouterLink, TabelaCartoesDirective],
  templateUrl: './novo-pedido.component.html',
})
export class NovoPedidoComponent implements OnInit {
  private pedidoCompraService = inject(PedidoCompraService);
  private fornecedorService = inject(FornecedorService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  registrado = output<void>();

  produtos = new BuscaProdutos();
  buscarFornecedores = (texto: string, pagina: number) => this.fornecedorService.listarResumos(pagina, 20, texto, true);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  nomeProduto = nomeProduto;
  totalItens = totalItens;
  rotuloFornecedor = (f: FornecedorResumo) => f.razaoSocial;
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;

  hoje = hoje();
  novo = this.pedidoVazio();
  itens: ItemPedido[] = [];
  produtoId: number | null = null;
  quantidade: number | null = null;
  salvando = false;

  constructor() {
    avisarAoSair(() => this.itens.length > 0 || !!this.produtoId || preenchido(this.novo.observacao));
  }

  ngOnInit(): void {
    this.itens = this.pedidoCompraService.pegarRascunho();
  }

  jaPedido(): boolean {
    return this.itens.some((i) => i.produto.id === this.produtoId);
  }

  novoItemValido(): boolean {
    return !!this.produtoId && inteiroPositivo(this.quantidade) && !this.jaPedido();
  }

  adicionarItem(): void {
    if (!this.novoItemValido()) {
      return;
    }
    const p = this.produtos.escolhido(this.produtoId!);
    this.itens = [...this.itens, {
      produto: { id: p.id, nome: p.nome, concentracao: p.concentracao }, quantidade: this.quantidade, valorUnitario: null,
    }];
    this.produtoId = null;
    this.quantidade = null;
  }

  removerItem(item: ItemPedido): void {
    this.itens = this.itens.filter((i) => i !== item);
  }

  itemCorreto(item: ItemPedido): boolean {
    return inteiroPositivo(item.quantidade) && (item.valorUnitario === null || item.valorUnitario > 0);
  }

  // Produto escolhido e ainda não adicionado: avisa para o pedido não ir sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.produtoId;
  }

  formValido(): boolean {
    return !!this.novo.fornecedorId && !!this.novo.unidadeSaudeId && this.itens.length > 0 && !this.itemPendente()
      && (!this.novo.previsaoEntrega || this.novo.previsaoEntrega >= this.hoje)
      && this.itens.every((i) => this.itemCorreto(i));
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.pedidoCompraService.registrar({
      fornecedorId: this.novo.fornecedorId!,
      unidadeSaudeId: this.novo.unidadeSaudeId!,
      previsaoEntrega: this.novo.previsaoEntrega || null,
      observacao: this.novo.observacao.trim() || null,
      itens: this.itens.map((i) => ({
        produtoId: i.produto.id, quantidade: i.quantidade!, valorUnitario: i.valorUnitario,
      })),
    }).subscribe({
      next: (pedido) => {
        this.toast.sucesso(`Pedido nº ${pedido.id} registrado para ${pedido.fornecedor.razaoSocial}.`);
        this.salvando = false;
        this.novo = this.pedidoVazio();
        this.itens = [];
        this.registrado.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  private pedidoVazio() {
    return {
      fornecedorId: null as number | null, unidadeSaudeId: null as number | null, previsaoEntrega: '', observacao: '',
    };
  }
}
