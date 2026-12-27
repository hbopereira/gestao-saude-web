import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { textoErro } from '../../../../../util/erros';
import { Viagem } from '../../../../model/transporte';
import { ViagemService } from '../../../viagem/viagem.service';

// Pede o motivo e cancela a viagem
@Component({
  selector: 'app-cancelar-viagem',
  imports: [EstornoComponent],
  templateUrl: './cancelar-viagem.component.html',
})
export class CancelarViagemComponent {
  private viagemService = inject(ViagemService);

  viagem = input.required<Viagem>();
  cancelada = output<Viagem>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  confirmar(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.viagemService.cancelar(this.viagem().id, motivo).subscribe({
      next: (viagem) => {
        this.salvando = false;
        this.cancelada.emit(viagem);
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
