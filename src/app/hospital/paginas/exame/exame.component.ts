import { Component, OnDestroy, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime } from 'rxjs';

import { ontem } from '../../../util/validacoes';
import { ListaExamesComponent } from './components/lista-exames/lista-exames.component';
import { FiltroExame } from './exame.service';

// O que falta fazer no hospital inteiro, o que o paciente vai fazer depois da alta e o que ficou pronto
@Component({
  selector: 'app-exame',
  imports: [FormsModule, ListaExamesComponent, NgIf],
  templateUrl: './exame.component.html',
})
export class ExameComponent implements OnDestroy {
  // A primeira da tela: a dos que faltam
  private pendencias = viewChild.required(ListaExamesComponent);

  aba: 'fazer' | 'depois' | 'prontos' = 'fazer';
  pendentes: FiltroExame = { status: ['PEDIDO', 'FEITO'], depoisDaAlta: false };
  depois: FiltroExame = { status: ['PEDIDO', 'FEITO'], depoisDaAlta: true };
  busca = '';
  // Desde ontem, para o plantão da noite não perder a lista à meia-noite
  prontos: FiltroExame = { status: ['PRONTO'], desde: ontem() };
  total: number | null = null;

  private digitacao = new Subject<void>();
  private assinatura = this.digitacao.pipe(debounceTime(300)).subscribe(() => (this.depois = { ...this.depois, busca: this.busca.trim() }));

  ngOnDestroy(): void {
    this.assinatura.unsubscribe();
  }

  digitou(): void {
    this.digitacao.next();
  }

  // Resultado anulado: o exame volta para a lista dos que faltam
  voltou(): void {
    this.pendencias().carregar();
  }
}
