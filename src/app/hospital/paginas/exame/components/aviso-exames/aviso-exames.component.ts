import { Component, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { Exame, SituacaoExames } from '../../../../model/exame';
import { ExameService } from '../../exame.service';

// Antes da saída: o que vai ser cancelado e o que continua
@Component({
  selector: 'app-aviso-exames',
  imports: [NgFor, NgIf],
  templateUrl: './aviso-exames.component.html',
})
export class AvisoExamesComponent {
  private exameService = inject(ExameService);
  private toast = inject(ToastService);

  situacao = input.required<SituacaoExames>();
  mudou = output<void>();

  salvando = false;

  deixarParaDepois(exame: Exame): void {
    this.salvando = true;
    this.toast.limpar();
    this.exameService.deixarParaDepoisDaAlta(exame.id).subscribe({
      next: () => {
        this.toast.sucesso(`${exame.nome} ficou para depois da alta.`);
        this.salvando = false;
        this.mudou.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
        this.mudou.emit();
      },
    });
  }
}
