import { Component, input } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { SituacaoAmbulancia, Transferencia } from '../../../../model/atendimento';
import { textoAmbulancia } from '../../../../util/ambulancia';

// Para onde o paciente vai e o que a ambulância precisa ter
@Component({
  selector: 'app-transferencia',
  imports: [FormsModule, NgIf],
  templateUrl: './transferencia.component.html',
})
export class TransferenciaComponent {
  // Os campos alteram o próprio objeto da consulta
  dados = input.required<Transferencia>();
  // Pedido já feito antes desta reavaliação
  situacao = input<SituacaoAmbulancia | null>(null);

  textoAmbulancia = textoAmbulancia;
}
