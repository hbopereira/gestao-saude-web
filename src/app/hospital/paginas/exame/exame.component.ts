import { Component, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';

import { ontem } from '../../../util/validacoes';
import { ListaExamesComponent } from './components/lista-exames/lista-exames.component';
import { FiltroExame } from './exame.service';

// O que falta fazer no hospital inteiro e o que ficou pronto
@Component({
  selector: 'app-exame',
  imports: [ListaExamesComponent, NgIf],
  templateUrl: './exame.component.html',
})
export class ExameComponent {
  // A primeira da tela: a dos que faltam
  private pendencias = viewChild.required(ListaExamesComponent);

  aba: 'fazer' | 'prontos' = 'fazer';
  pendentes: FiltroExame = { status: ['PEDIDO', 'FEITO'] };
  // Desde ontem, para o plantão da noite não perder a lista à meia-noite
  prontos: FiltroExame = { status: ['PRONTO'], desde: ontem() };
  total: number | null = null;

  // Resultado anulado: o exame volta para a lista dos que faltam
  voltou(): void {
    this.pendencias().carregar();
  }
}
