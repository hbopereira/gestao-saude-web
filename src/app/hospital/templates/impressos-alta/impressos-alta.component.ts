import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';

import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { ImpressaoAlta, ReceitaImpressa } from '../../model/alta';
import { PedidoExameImpresso } from '../../model/exame';
import { FolhaPedidoExameComponent } from '../../paginas/exame/components/folha-pedido-exame/folha-pedido-exame.component';
import { ExameService } from '../../paginas/exame/exame.service';
import { AtendimentoService } from '../../paginas/pronto-atendimento/atendimento.service';

// O que o paciente leva na alta, para o médico assinar: receita e pedido de exame. Abre a impressão assim que aparece
@Component({
  selector: 'app-impressos-alta',
  imports: [DatePipe, FolhaPedidoExameComponent, NgFor, NgIf],
  templateUrl: './impressos-alta.component.html',
})
export class ImpressosAltaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private exameService = inject(ExameService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  impressao = input.required<ImpressaoAlta>();
  fechada = output<void>();

  carregado = false;
  receita: ReceitaImpressa | null = null;
  exames: PedidoExameImpresso | null = null;

  ngOnInit(): void {
    const { atendimentoId, receita, exames } = this.impressao();
    forkJoin({
      receita: receita ? this.atendimentoService.receita(atendimentoId) : of(null),
      exames: exames ? this.exameService.pedidoImpresso(atendimentoId) : of(null),
    }).subscribe({
      next: (folhas) => {
        this.receita = folhas.receita;
        this.exames = folhas.exames;
        this.carregado = true;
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
