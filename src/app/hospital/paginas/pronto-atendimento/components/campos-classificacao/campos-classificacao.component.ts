import { Component, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { CamposComErro } from '../../../../../util/erros';
import { RISCOS } from '../../../../constantes/hospital';
import { Classificacao } from '../../../../model/atendimento';

// Queixa, alergias, sinais vitais e cor. Usado na classificação e ao digitar a ficha de papel
@Component({
  selector: 'app-campos-classificacao',
  imports: [ErroCampoDirective, FormsModule, NgFor, NgIf],
  templateUrl: './campos-classificacao.component.html',
})
export class CamposClassificacaoComponent {
  // Os dados da tela: os campos alteram o próprio
  dados = input.required<Classificacao>();
  campos = input<CamposComErro>({});
  // Na tela larga, dentro de meia tela
  coluna = input(false);
  comCor = input(true);

  riscos = RISCOS;
}
