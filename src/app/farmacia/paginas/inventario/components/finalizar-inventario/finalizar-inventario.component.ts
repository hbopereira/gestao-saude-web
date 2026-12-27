import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { Inventario, ResumoInventario } from '../../../../model/inventario';
import { InventarioService } from '../../inventario.service';

export type AcaoInventario = 'CONCLUIR' | 'CANCELAR';

// Confirma a conclusão, que acerta o estoque, ou o cancelamento, que descarta a contagem
@Component({
  selector: 'app-finalizar-inventario',
  imports: [EstornoComponent],
  templateUrl: './finalizar-inventario.component.html',
})
export class FinalizarInventarioComponent {
  private inventarioService = inject(InventarioService);
  private toast = inject(ToastService);

  inventarioId = input.required<number>();
  acao = input.required<AcaoInventario>();
  resumo = input<ResumoInventario | null>(null);
  finalizado = output<Inventario>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  descricao(): string {
    if (this.acao() === 'CANCELAR') {
      return 'As contagens digitadas são descartadas e o estoque não muda.';
    }
    const r = this.resumo()!;
    const semContar = r.total - r.contados;
    return (r.divergentes ? `Lotes com o saldo acertado: ${r.divergentes}.` : 'Nenhuma diferença: o estoque não muda.')
      + (semContar ? ` Lotes sem contagem, que ficam como estão: ${semContar}.` : '');
  }

  confirmar(texto: string): void {
    const concluir = this.acao() === 'CONCLUIR';
    const id = this.inventarioId();
    this.salvando = true;
    this.erro = '';
    (concluir ? this.inventarioService.concluir(id, texto || null) : this.inventarioService.cancelar(id, texto))
      .subscribe({
        next: (inventario) => {
          this.salvando = false;
          this.toast.sucesso(concluir ? 'Inventário concluído. O estoque foi acertado.' : 'Inventário cancelado.');
          this.finalizado.emit(inventario);
        },
        error: (e: HttpErrorResponse) => {
          this.erro = textoErro(e);
          this.salvando = false;
        },
      });
  }
}
