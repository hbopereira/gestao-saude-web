import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { Medicacao } from '../../../../model/medicacao';
import { MedicacaoService } from '../../medicacao.service';

// Corrige a medicação lançada como aplicada por engano: paciente, lote ou quantidade errados
@Component({
  selector: 'app-desfazer-aplicacao',
  imports: [EstornoComponent],
  templateUrl: './desfazer-aplicacao.component.html',
})
export class DesfazerAplicacaoComponent {
  private medicacaoService = inject(MedicacaoService);
  private toast = inject(ToastService);

  medicacao = input.required<Medicacao>();
  desfeita = output<void>();
  fechada = output<void>();

  salvando = false;
  erro = '';

  descricao(): string {
    const m = this.medicacao();
    const estoque = m.lote
      ? `Volta ao estoque: ${m.quantidade} do lote ${m.lote}${m.localEstoque ? ', ' + m.localEstoque : ''}.`
      : 'O estoque não muda.';
    return `${m.medicamento}, ${m.pacienteNome}. ${estoque}`;
  }

  desfazer(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.medicacaoService.desfazer(this.medicacao().id, motivo).subscribe({
      next: ({ voltouParaLista }) => {
        this.toast.sucesso(voltouParaLista ? 'Aplicação desfeita. A dose voltou para a lista de aplicar.' : 'Aplicação desfeita.');
        this.salvando = false;
        this.desfeita.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
