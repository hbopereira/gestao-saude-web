import { Component, effect, inject, input, model, untracked } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ItemLote } from '../../model/item-lote';
import { Lote } from '../../model/lote';
import { Produto } from '../../model/produto';
import { ProdutoService } from '../../paginas/produto/produto.service';
import { SaldoLoteService } from '../../paginas/saldo-lote/saldo-lote.service';
import { hoje, inteiroPositivo } from '../../../util/validacoes';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { textoErro } from '../../../util/erros';

// Monta a lista de lotes de uma unidade, usada na dispensação e na transferência
@Component({
  selector: 'app-itens-lote',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, TabelaCartoesDirective],
  templateUrl: './itens-lote.component.html',
})
export class ItensLoteComponent {
  private produtoService = inject(ProdutoService);
  private saldoLoteService = inject(SaldoLoteService);

  unidadeId = input.required<number | null>();
  // Mostra o campo de dias de tratamento (dispensação)
  comDias = input(false);
  // Deixa mudar a quantidade de um item que já está na lista
  editavel = input(false);
  itens = model.required<ItemLote[]>();

  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto, true);
  nomeProduto = (p: Produto | { id: number }) =>
    [(p as Produto).nome, (p as Produto).concentracao].filter(Boolean).join(' ');

  produtoId: number | null = null;
  loteId: number | null = null;
  quantidade: number | null = null;
  dias: number | null = null;

  lotes: Lote[] = [];
  carregando = false;
  erro = '';
  private requisicao?: Subscription;

  constructor() {
    // Os lotes são da unidade: ao trocá-la, o que estava em digitação não vale mais
    effect(() => {
      this.unidadeId();
      untracked(() => {
        this.produtoId = null;
        this.carregarLotes();
      });
    });
  }

  carregarLotes(): void {
    this.requisicao?.unsubscribe();
    this.lotes = [];
    this.loteId = null;
    this.erro = '';
    this.carregando = false;
    const unidade = this.unidadeId();
    if (!unidade || !this.produtoId) {
      return;
    }
    this.carregando = true;
    this.requisicao = this.saldoLoteService.listar(0, 50, this.produtoId, unidade, true).subscribe({
      next: (resposta) => {
        // Vencido não é entregue nem transferido; e cada lote entra uma vez só
        this.lotes = resposta.content.filter(
          (l) => l.validade >= hoje() && !this.itens().some((i) => i.lote.id === l.id));
        // Sugere o que vence primeiro
        this.loteId = this.lotes[0]?.id ?? null;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e, 'Não foi possível consultar os lotes. Tente novamente.');
        this.carregando = false;
      },
    });
  }

  acimaDoSaldo(): boolean {
    const lote = this.lotes.find((l) => l.id === this.loteId);
    return !!lote && (this.quantidade ?? 0) > (lote.quantidade ?? 0);
  }

  valido(): boolean {
    return !!this.loteId && inteiroPositivo(this.quantidade) && !this.acimaDoSaldo()
      && (this.dias === null || inteiroPositivo(this.dias));
  }

  // Digitou um item e ainda não clicou em Adicionar: a tela avisa antes de enviar sem ele
  get pendente(): boolean {
    return !!this.produtoId;
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    const lote = this.lotes.find((l) => l.id === this.loteId)!;
    this.itens.set([...this.itens(), { lote, quantidade: this.quantidade!, diasTratamento: this.dias }]);
    this.produtoId = null;
    this.quantidade = null;
    this.dias = null;
    this.carregarLotes();
  }

  porLote = (_: number, item: ItemLote) => item.lote.id;

  mudarQuantidade(item: ItemLote, quantidade: number): void {
    this.itens.set(this.itens().map((i) => (i === item ? { ...i, quantidade } : i)));
  }

  quantidadeInvalida(item: ItemLote): boolean {
    return !inteiroPositivo(item.quantidade) || item.quantidade > (item.lote.quantidade ?? 0);
  }

  remover(item: ItemLote): void {
    this.itens.set(this.itens().filter((i) => i !== item));
    this.carregarLotes();
  }
}
