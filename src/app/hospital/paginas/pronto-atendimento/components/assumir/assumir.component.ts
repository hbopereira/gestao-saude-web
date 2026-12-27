import { Component, ElementRef, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { FichaAtendimento, ItemFila } from '../../../../model/atendimento';
import { AtendimentoService } from '../../atendimento.service';

// Confirma antes de passar para este médico o paciente que está com outro
@Component({
  selector: 'app-assumir',
  imports: [JanelaComponent, NgIf],
  templateUrl: './assumir.component.html',
})
export class AssumirComponent {
  private atendimentoService = inject(AtendimentoService);
  private botaoVoltar = viewChild.required<ElementRef<HTMLButtonElement>>('botaoVoltar');

  item = input.required<ItemFila>();
  assumido = output<FichaAtendimento>();
  fechado = output<void>();

  salvando = false;
  erro = '';

  constructor() {
    afterNextRender(() => this.botaoVoltar().nativeElement.focus());
  }

  confirmar(): void {
    if (this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.atendimentoService.assumir(this.item().id, this.item().medicoId!).subscribe({
      next: (ficha) => this.assumido.emit(ficha),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechado.emit();
    }
  }
}
