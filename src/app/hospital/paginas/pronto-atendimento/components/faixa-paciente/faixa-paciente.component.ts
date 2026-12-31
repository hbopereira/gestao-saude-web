import { Component, input } from '@angular/core';
import { DatePipe, NgIf, NgTemplateOutlet } from '@angular/common';

import { RISCOS } from '../../../../constantes/hospital';
import { FichaAtendimento } from '../../../../model/atendimento';
import { horaOuDia, idade } from '../../../../util/tempo';
import { SinaisFichaComponent } from '../sinais-ficha/sinais-ficha.component';

// Quem é o paciente, a cor, a alergia e os sinais. Os botões da tela vão dentro, à direita
@Component({
  selector: 'app-faixa-paciente',
  imports: [DatePipe, NgIf, NgTemplateOutlet, SinaisFichaComponent],
  templateUrl: './faixa-paciente.component.html',
  styleUrl: './faixa-paciente.component.css',
})
export class FaixaPacienteComponent {
  ficha = input.required<FichaAtendimento>();
  // Atendimento que já passou: a idade é a daquele dia, e a chegada vai com a data inteira
  anterior = input(false);
  // O que dizer no lugar da cor, quando não há
  semCor = input('');

  idade = idade;
  horaOuDia = horaOuDia;
  dia = () => this.anterior() ? new Date(this.ficha().chegadaEm) : undefined;
  temSinais = () => {
    const f = this.ficha();
    return [f.pressaoSistolica, f.batimentos, f.respiracao, f.temperatura, f.saturacao, f.glicemia].some((s) => s !== null);
  };
  risco = (valor: string | null) => RISCOS.find((r) => r.valor === valor);
}
