import { Component, input } from '@angular/core';
import { NgIf, NgTemplateOutlet } from '@angular/common';

import { RISCOS } from '../../../../constantes/hospital';
import { FichaAtendimento } from '../../../../model/atendimento';
import { horaOuDia, idade } from '../../../../util/tempo';
import { SinaisFichaComponent } from '../sinais-ficha/sinais-ficha.component';

// Quem é o paciente, a cor, a alergia e os sinais. Os botões da tela vão dentro, à direita
@Component({
  selector: 'app-faixa-paciente',
  imports: [NgIf, NgTemplateOutlet, SinaisFichaComponent],
  templateUrl: './faixa-paciente.component.html',
  styleUrl: './faixa-paciente.component.css',
})
export class FaixaPacienteComponent {
  ficha = input.required<FichaAtendimento>();

  idade = idade;
  horaOuDia = horaOuDia;
  risco = (valor: string | null) => RISCOS.find((r) => r.valor === valor);
}
