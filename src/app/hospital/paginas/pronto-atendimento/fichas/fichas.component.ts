import { Component, inject, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { ItemFila, StatusAtendimento } from '../../../model/atendimento';
import { AtendimentoService } from '../atendimento.service';
import { DigitarFichaComponent } from '../components/digitar-ficha/digitar-ficha.component';
import { FichaImpressaComponent } from '../components/ficha-impressa/ficha-impressa.component';
import { FilaComponent } from '../components/fila/fila.component';

// Quem o médico atende na folha, até a enfermagem copiar a ficha. Quem ficou em observação só é digitado na saída
@Component({
  selector: 'app-fichas',
  imports: [DigitarFichaComponent, FichaImpressaComponent, FilaComponent, NgIf],
  templateUrl: './fichas.component.html',
})
export class FichasComponent {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  private fila = viewChild(FilaComponent);

  naEspera: StatusAtendimento[] = ['AGUARDANDO_CLASSIFICACAO', 'AGUARDANDO_MEDICO'];
  digitando: ItemFila | null = null;
  passando = false;
  // Atendimento com a ficha de papel aberta para imprimir
  imprimindo: number | null = null;

  abrir(item: ItemFila): void {
    this.toast.limpar();
    this.digitando = item;
  }

  passarParaSistema(item: ItemFila): void {
    this.passando = true;
    this.toast.limpar();
    this.atendimentoService.passarParaSistema(item.id).subscribe({
      next: () => {
        this.toast.sucesso(`Senha ${item.senha} ${item.risco ? 'na fila do médico' : 'na Classificação de risco'}.`);
        this.passando = false;
        this.fila()?.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.passando = false;
      },
    });
  }
}
