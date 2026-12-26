import { Component, HostListener, input, output } from '@angular/core';

import { Exame } from '../../../../model/exame';
import { AnexosExameComponent } from '../anexos-exame/anexos-exame.component';

// Janela com os arquivos de um exame, para abrir ou acrescentar depois do resultado
@Component({
  selector: 'app-arquivos-exame',
  imports: [AnexosExameComponent],
  templateUrl: './arquivos-exame.component.html',
})
export class ArquivosExameComponent {
  exame = input.required<Exame>();
  mudou = output<void>();
  fechada = output<void>();

  // Exame cancelado ou anulado só mostra o que já tinha
  valendo(): boolean {
    return this.exame().status !== 'CANCELADO' && this.exame().status !== 'ANULADO';
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    this.fechada.emit();
  }
}
