import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { PedidoCompra } from '../../../../model/pedido-compra';
import { PedidoCompraService } from '../../pedido-compra.service';

// Pede o motivo e cancela o pedido, ou encerra o que já teve parte recebida
@Component({
  selector: 'app-encerrar-pedido',
  imports: [EstornoComponent],
  templateUrl: './encerrar-pedido.component.html',
})
export class EncerrarPedidoComponent {
  private pedidoCompraService = inject(PedidoCompraService);
  private toast = inject(ToastService);

  pedido = input.required<PedidoCompra>();
  encerrado = output<void>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  titulo(): string {
    return this.pedido().status === 'PENDENTE' ? 'Cancelar pedido' : 'Encerrar pedido';
  }

  confirmar(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.pedidoCompraService.encerrar(this.pedido().id, motivo).subscribe({
      next: (pedido) => {
        this.toast.sucesso(`Pedido nº ${pedido.id} ${pedido.status === 'CANCELADO' ? 'cancelado' : 'encerrado'}.`);
        this.salvando = false;
        this.encerrado.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
