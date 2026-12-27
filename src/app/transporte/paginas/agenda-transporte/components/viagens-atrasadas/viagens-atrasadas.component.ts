import { Component, input, model, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { formatarPlaca } from '../../../../../util/validacoes';
import { Viagem } from '../../../../model/transporte';
import { atraso } from '../../../viagem/util/ocupacao';

// Aviso das viagens que já deviam ter saído ou voltado, de qualquer dia
@Component({
  selector: 'app-viagens-atrasadas',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './viagens-atrasadas.component.html',
})
export class ViagensAtrasadasComponent {
  viagens = input.required<Viagem[]>();
  verTodas = model(false);
  ver = output<Viagem>();
  registrar = output<Viagem>();

  atraso = atraso;
  formatarPlaca = formatarPlaca;
}
