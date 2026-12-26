import { Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro } from '../../../../../util/erros';
import { agora } from '../../../../../util/validacoes';
import { Obito } from '../../../../model/atendimento';

// Os dados do óbito, no atendimento e na saída do internado
@Component({
  selector: 'app-obito',
  imports: [ErroCampoDirective, FormsModule],
  templateUrl: './obito.component.html',
})
export class ObitoComponent {
  dados = input.required<Obito>();
  paciente = input.required<string>();
  campos = input<CamposComErro>({});

  agora = agora();
}
