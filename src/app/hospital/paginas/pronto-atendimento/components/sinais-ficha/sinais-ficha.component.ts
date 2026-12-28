import { Component, input } from '@angular/core';
import { DecimalPipe, NgIf } from '@angular/common';

import { Sinais } from '../../../../model/atendimento';

// Os sinais medidos na classificação, em uma linha. Só mostra os que foram medidos
@Component({
  selector: 'app-sinais-ficha',
  imports: [DecimalPipe, NgIf],
  templateUrl: './sinais-ficha.component.html',
  host: { class: 'd-flex flex-wrap column-gap-4' },
})
export class SinaisFichaComponent {
  sinais = input.required<Sinais>();
}
