import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ReceitaImpressa } from '../../../../model/alta';
import { AtendimentoService } from '../../atendimento.service';

// Receita da alta no papel, para o médico assinar. Abre a impressão assim que aparece
@Component({
  selector: 'app-receita-impressa',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './receita-impressa.component.html',
})
export class ReceitaImpressaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  atendimentoId = input.required<number>();
  fechada = output<void>();

  dados: ReceitaImpressa | null = null;

  ngOnInit(): void {
    this.atendimentoService.receita(this.atendimentoId()).subscribe({
      next: (dados) => {
        this.dados = dados;
        window.scrollTo({ top: 0 });
        afterNextRender(() => this.imprimir(), { injector: this.injector });
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.fechada.emit();
      },
    });
  }

  imprimir(): void {
    window.print();
  }
}
