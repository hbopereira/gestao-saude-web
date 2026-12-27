import { Component, OnChanges, OnDestroy, SimpleChanges, inject, input, model, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ItemLote } from '../../../../model/item-lote';
import { Requisicao } from '../../../../model/requisicao';
import { ItensLoteComponent } from '../../../../templates/itens-lote/itens-lote.component';
import { nomeProduto } from '../../../../util/produto';
import { RequisicaoService } from '../../requisicao.service';

// Escolha dos lotes que vão sair, já com a sugestão do que vence primeiro
@Component({
  selector: 'app-atender-requisicao',
  imports: [FormsModule, ItensLoteComponent, NgFor, NgIf],
  templateUrl: './atender-requisicao.component.html',
})
export class AtenderRequisicaoComponent implements OnChanges, OnDestroy {
  private requisicaoService = inject(RequisicaoService);
  private toast = inject(ToastService);
  private itensLote = viewChild(ItensLoteComponent);

  requisicao = input.required<Requisicao>();
  // A tela trava os botões da tabela enquanto salva
  salvando = model(false);
  atendida = output<void>();
  // Não deu: a situação pode ter mudado por outra pessoa
  falhou = output<void>();
  fechada = output<void>();

  nomeProduto = nomeProduto;
  lotes: ItemLote[] = [];
  observacaoEnvio = '';
  carregandoSugestao = false;
  private sugestao?: Subscription;

  ngOnChanges(mudou: SimpleChanges): void {
    if (mudou['requisicao']) {
      this.sugerir();
    }
  }

  ngOnDestroy(): void {
    this.sugestao?.unsubscribe();
  }

  enviando(produtoId: number): number {
    return this.lotes.filter((l) => l.lote.produto.id === produtoId)
      .reduce((soma, l) => soma + l.quantidade, 0);
  }

  // O que impede o envio; vazio quando está tudo certo
  problema(): string {
    if (this.itensLote()?.pendente) {
      return 'Há um produto escolhido que ainda não foi adicionado. Clique em Adicionar item ou limpe o campo.';
    }
    const itens = this.requisicao().itens;
    const demais = itens.find((i) => this.enviando(i.produto.id) > i.quantidade);
    if (demais) {
      return `Foram pedidos ${demais.quantidade} de ${this.nomeProduto(demais.produto)}. Remova o lote e adicione com a quantidade certa.`;
    }
    const fora = this.lotes.find((l) => !itens.some((i) => i.produto.id === l.lote.produto.id));
    return fora ? `${this.nomeProduto(fora.lote.produto)} não foi pedido nesta requisição.` : '';
  }

  // Envio menor que o pedido é permitido, mas a tela avisa
  parcial(): boolean {
    return this.lotes.length > 0 && !!this.requisicao().itens.some((i) => this.enviando(i.produto.id) < i.quantidade);
  }

  atender(): void {
    if (this.salvando() || this.lotes.length === 0 || this.problema()) {
      return;
    }
    this.salvando.set(true);
    this.toast.limpar();
    this.requisicaoService.atender(this.requisicao().id, this.observacaoEnvio.trim() || null,
      this.lotes.map((l) => ({ loteId: l.lote.id, quantidade: l.quantidade }))).subscribe({
      next: (r) => {
        this.toast.sucesso(`Requisição nº ${r.id} atendida. O saldo entra em ${r.solicitante.nome} quando o recebimento for confirmado em Transferências.`);
        this.salvando.set(false);
        this.atendida.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando.set(false);
        this.falhou.emit();
      },
    });
  }

  private sugerir(): void {
    this.sugestao?.unsubscribe();
    this.lotes = [];
    this.observacaoEnvio = '';
    this.carregandoSugestao = true;
    this.sugestao = this.requisicaoService.sugerir(this.requisicao().id).subscribe({
      next: (sugestao) => {
        this.lotes = sugestao.map((s) => ({ ...s, diasTratamento: null }));
        this.carregandoSugestao = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregandoSugestao = false;
      },
    });
  }
}
