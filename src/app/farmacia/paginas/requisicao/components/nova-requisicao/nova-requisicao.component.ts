import { Component, inject, model, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo, preenchido } from '../../../../../util/validacoes';
import { ProdutoResumo } from '../../../../model/produto';
import { UnidadeSaudeResumo } from '../../../../model/unidade-saude';
import { BuscaProdutos, nomeProduto } from '../../../../util/produto';
import { UnidadeSaudeService } from '../../../unidade-saude/unidade-saude.service';
import { RequisicaoService } from '../../requisicao.service';

// Formulário do pedido de uma unidade para outra
@Component({
  selector: 'app-nova-requisicao',
  imports: [BuscaSelectComponent, FormsModule, NgFor, NgIf],
  templateUrl: './nova-requisicao.component.html',
})
export class NovaRequisicaoComponent {
  private requisicaoService = inject(RequisicaoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // A tela trava os botões da tabela enquanto salva
  salvando = model(false);
  enviada = output<void>();

  produtos = new BuscaProdutos();
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  nomeProduto = nomeProduto;
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;

  solicitanteId: number | null = null;
  fornecedoraId: number | null = null;
  observacao = '';
  itens: { produto: ProdutoResumo; quantidade: number }[] = [];
  produtoId: number | null = null;
  quantidade: number | null = null;

  constructor() {
    avisarAoSair(() => this.itens.length > 0 || !!this.produtoId || preenchido(this.observacao));
  }

  mesmaUnidade(): boolean {
    return !!this.solicitanteId && this.solicitanteId === this.fornecedoraId;
  }

  jaPedido(): boolean {
    return this.itens.some((i) => i.produto.id === this.produtoId);
  }

  itemValido(): boolean {
    return !!this.produtoId && inteiroPositivo(this.quantidade) && !this.jaPedido();
  }

  adicionarItem(): void {
    if (!this.itemValido()) {
      return;
    }
    this.itens = [...this.itens, { produto: this.produtos.escolhido(this.produtoId!), quantidade: this.quantidade! }];
    this.produtoId = null;
    this.quantidade = null;
  }

  // Produto escolhido e ainda não adicionado: avisa para o pedido não ir sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.produtoId;
  }

  formValido(): boolean {
    return !!this.solicitanteId && !!this.fornecedoraId && !this.mesmaUnidade() && this.itens.length > 0
      && !this.itemPendente();
  }

  solicitar(): void {
    if (!this.formValido() || this.salvando()) {
      return;
    }
    this.salvando.set(true);
    this.toast.limpar();
    this.requisicaoService.solicitar({
      solicitanteId: this.solicitanteId!,
      fornecedoraId: this.fornecedoraId!,
      observacao: this.observacao.trim() || null,
      itens: this.itens.map((i) => ({ produtoId: i.produto.id, quantidade: i.quantidade })),
    }).subscribe({
      next: (r) => {
        this.toast.sucesso(`Requisição nº ${r.id} enviada para ${r.fornecedora.nome}.`);
        this.salvando.set(false);
        this.itens = [];
        this.observacao = '';
        this.enviada.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando.set(false);
      },
    });
  }
}
