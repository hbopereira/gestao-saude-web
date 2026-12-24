import { Component, OnChanges, OnDestroy, SimpleChanges, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription, forkJoin } from 'rxjs';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje } from '../../../../../util/validacoes';
import { ItemLote } from '../../../../model/item-lote';
import { ItemReceitaAberta, ReceitaAberta } from '../../../../model/receita';
import { SaldoLoteService } from '../../../saldo-lote/saldo-lote.service';
import { DispensacaoService } from '../../dispensacao.service';

export interface ReceitaEscolhida {
  receita: ReceitaAberta;
  itens: ItemLote[];
}

// Avisa que o paciente saiu do hospital com receita e monta a entrega com os lotes que vencem primeiro
@Component({
  selector: 'app-receitas-hospital',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './receitas-hospital.component.html',
})
export class ReceitasHospitalComponent implements OnChanges, OnDestroy {
  private dispensacaoService = inject(DispensacaoService);
  private saldoLoteService = inject(SaldoLoteService);
  private toast = inject(ToastService);

  pacienteId = input<number | null>(null);
  unidadeId = input<number | null>(null);
  // A que está sendo entregue agora
  usandoId = input<number | null>(null);
  usar = output<ReceitaEscolhida>();
  deixar = output<void>();

  receitas: ReceitaAberta[] = [];
  montando = false;
  // Produtos sem saldo na unidade, conferidos ao usar a receita
  semEstoque = new Set<number>();
  private consulta?: Subscription;

  ngOnChanges(mudou: SimpleChanges): void {
    // O estoque conferido era de outra unidade ou de outro paciente
    if (mudou['pacienteId'] || mudou['unidadeId']) {
      this.semEstoque.clear();
    }
    if (mudou['pacienteId']) {
      this.carregar();
    }
  }

  ngOnDestroy(): void {
    this.consulta?.unsubscribe();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.montando = false;
    this.receitas = [];
    const paciente = this.pacienteId();
    if (!paciente) {
      return;
    }
    this.consulta = this.dispensacaoService.receitasAbertas(paciente).subscribe({
      next: (resposta) => (this.receitas = resposta.content),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  falta(item: ItemReceitaAberta): number {
    return Math.max(0, item.quantidade - item.entregue);
  }

  escolher(receita: ReceitaAberta): void {
    const unidade = this.unidadeId();
    const itens = receita.itens.filter((i) => i.produtoId && this.falta(i) > 0);
    if (!unidade || this.montando || !itens.length) {
      return;
    }
    this.montando = true;
    this.consulta = forkJoin(itens.map((i) => this.saldoLoteService.listar(0, 50, i.produtoId, unidade, true))).subscribe({
      next: (respostas) => {
        this.montando = false;
        this.semEstoque.clear();
        const entrega = itens.flatMap((item, n) => this.separar(item, respostas[n].content.filter((l) => l.validade >= hoje())));
        this.usar.emit({ receita, itens: entrega });
      },
      error: (e: HttpErrorResponse) => {
        this.montando = false;
        this.toast.erro(textoErro(e));
      },
    });
  }

  // Do que vence primeiro; passa para o próximo lote quando um não basta
  private separar(item: ItemReceitaAberta, lotes: ItemLote['lote'][]): ItemLote[] {
    let falta = this.falta(item);
    const itens: ItemLote[] = [];
    for (const lote of lotes) {
      const quantidade = Math.min(falta, lote.quantidade ?? 0);
      if (quantidade > 0) {
        itens.push({ lote, quantidade, diasTratamento: item.dias });
        falta -= quantidade;
      }
    }
    if (!itens.length) {
      this.semEstoque.add(item.id);
    }
    return itens;
  }
}
