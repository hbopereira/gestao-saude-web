import { Component, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { descricaoVia } from '../../../../constantes/medicacao';
import { ParaAplicar } from '../../../../model/medicacao';
import { MedicacaoService } from '../../medicacao.service';
import { EscolherLoteComponent } from '../escolher-lote/escolher-lote.component';

// Janela que confirma a aplicação e dá baixa no lote usado
@Component({
  selector: 'app-aplicar-medicacao',
  imports: [EscolherLoteComponent, JanelaComponent, NgIf],
  templateUrl: './aplicar-medicacao.component.html',
})
export class AplicarMedicacaoComponent {
  private medicacaoService = inject(MedicacaoService);

  medicacao = input.required<ParaAplicar>();
  aplicada = output<void>();
  fechada = output<void>();

  escolha = viewChild(EscolherLoteComponent);

  salvando = false;
  erro = '';
  descricaoVia = descricaoVia;

  semBaixa(): boolean {
    return !!this.escolha()?.semBaixa;
  }

  valido(): boolean {
    return !this.salvando && !!this.escolha()?.valido();
  }

  confirmar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.medicacaoService.aplicar(this.medicacao(), this.escolha()!.saida()).subscribe({
      next: () => this.aplicada.emit(),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
