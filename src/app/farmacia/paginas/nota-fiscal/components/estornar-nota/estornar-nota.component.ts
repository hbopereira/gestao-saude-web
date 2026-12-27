import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { NotaFiscal } from '../../../../model/nota-fiscal';
import { NotaFiscalService } from '../../nota-fiscal.service';

// Pede o motivo e estorna a nota inteira
@Component({
  selector: 'app-estornar-nota',
  imports: [EstornoComponent],
  templateUrl: './estornar-nota.component.html',
})
export class EstornarNotaComponent {
  private notaService = inject(NotaFiscalService);
  private toast = inject(ToastService);

  nota = input.required<NotaFiscal>();
  estornada = output<void>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  confirmar(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.notaService.estornar(this.nota().id, motivo).subscribe({
      next: (estornada) => {
        this.toast.sucesso(`Nota ${estornada.numero} estornada. Os itens saíram do estoque.`);
        this.salvando = false;
        this.estornada.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
