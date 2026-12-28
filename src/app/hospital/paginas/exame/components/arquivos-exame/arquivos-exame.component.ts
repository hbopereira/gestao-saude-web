import { Component, input, output } from '@angular/core';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { Exame } from '../../../../model/exame';
import { AnexosExameComponent } from '../anexos-exame/anexos-exame.component';

// Janela com os arquivos de um exame, para abrir ou acrescentar depois do resultado
@Component({
  selector: 'app-arquivos-exame',
  imports: [AnexosExameComponent, JanelaComponent],
  templateUrl: './arquivos-exame.component.html',
})
export class ArquivosExameComponent {
  exame = input.required<Exame>();
  soLeitura = input(false);
  mudou = output<void>();
  fechada = output<void>();

  // Exame cancelado ou anulado só mostra o que já tinha
  valendo(): boolean {
    return this.exame().status !== 'CANCELADO' && this.exame().status !== 'ANULADO';
  }

  fechar(): void {
    this.fechada.emit();
  }
}
