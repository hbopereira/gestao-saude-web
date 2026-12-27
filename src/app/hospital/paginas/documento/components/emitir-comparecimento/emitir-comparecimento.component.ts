import { Component, OnInit, input } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { agora } from '../../../../../util/validacoes';
import { JanelaDocumento } from '../../../../util/janela-documento';

// Só o horário em que a pessoa esteve no hospital, sem o motivo
@Component({
  selector: 'app-emitir-comparecimento',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgIf],
  templateUrl: './emitir-comparecimento.component.html',
})
export class EmitirComparecimentoComponent extends JanelaDocumento implements OnInit {
  chegadaEm = input.required<string>();
  saidaEm = input<string | null>(null);

  entrada = '';
  saida = '';

  ngOnInit(): void {
    this.entrada = this.chegadaEm().substring(0, 16);
    this.saida = this.saidaEm()?.substring(0, 16) ?? agora();
  }

  valido(): boolean {
    return !!this.entrada && !!this.saida && this.saida >= this.entrada && !this.salvando;
  }

  protected enviar() {
    return this.documentoService.emitirComparecimento({ atendimentoId: this.atendimentoId(), entrada: this.entrada, saida: this.saida });
  }
}
