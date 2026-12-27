import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { Requisicao } from '../../../../model/requisicao';
import { RequisicaoService } from '../../requisicao.service';

// Pede o motivo e cancela a requisição
@Component({
  selector: 'app-cancelar-requisicao',
  imports: [EstornoComponent],
  templateUrl: './cancelar-requisicao.component.html',
})
export class CancelarRequisicaoComponent {
  private requisicaoService = inject(RequisicaoService);
  private toast = inject(ToastService);

  requisicao = input.required<Requisicao>();
  cancelada = output<void>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  confirmar(motivo: string): void {
    const id = this.requisicao().id;
    this.salvando = true;
    this.erro = '';
    this.requisicaoService.cancelar(id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`Requisição nº ${id} cancelada.`);
        this.salvando = false;
        this.cancelada.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
