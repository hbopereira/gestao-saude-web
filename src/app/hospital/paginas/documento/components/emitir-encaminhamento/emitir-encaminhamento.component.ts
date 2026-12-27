import { Component } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { preenchido } from '../../../../../util/validacoes';
import { JanelaDocumento } from '../../../../util/janela-documento';

@Component({
  selector: 'app-emitir-encaminhamento',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgIf],
  templateUrl: './emitir-encaminhamento.component.html',
})
export class EmitirEncaminhamentoComponent extends JanelaDocumento {
  especialidade = '';
  motivo = '';
  observacao = '';

  valido(): boolean {
    return preenchido(this.especialidade) && preenchido(this.motivo) && !this.salvando;
  }

  protected enviar() {
    return this.documentoService.emitirEncaminhamento({
      atendimentoId: this.atendimentoId(), especialidade: this.especialidade.trim(), motivo: this.motivo.trim(), observacao: this.observacao.trim() || null,
    });
  }
}
