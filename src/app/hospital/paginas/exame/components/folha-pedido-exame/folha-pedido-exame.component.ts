import { Component, input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { formatarCns, formatarCpf } from '../../../../../util/validacoes';
import { PedidoExameImpresso } from '../../../../model/exame';

// O pedido que o paciente leva, uma folha para cada médico que pediu
@Component({
  selector: 'app-folha-pedido-exame',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './folha-pedido-exame.component.html',
})
export class FolhaPedidoExameComponent {
  pedido = input.required<PedidoExameImpresso>();

  formatarCpf = formatarCpf;
  formatarCns = formatarCns;
}
