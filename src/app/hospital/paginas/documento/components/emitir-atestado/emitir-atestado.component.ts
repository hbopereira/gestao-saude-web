import { Component, OnInit, input } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { hoje, inteiroPositivo, preenchido } from '../../../../../util/validacoes';
import { JanelaDocumento } from '../../../../util/janela-documento';

@Component({
  selector: 'app-emitir-atestado',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgIf],
  templateUrl: './emitir-atestado.component.html',
})
export class EmitirAtestadoComponent extends JanelaDocumento implements OnInit {
  chegadaEm = input.required<string>();
  cid = input<string | null>(null);

  dias: number | null = 1;
  inicio = hoje();
  // O CID só vai para o papel se o paciente autorizar
  autorizouCid = false;
  codigo = '';
  observacao = '';

  ngOnInit(): void {
    this.codigo = this.cid() ?? '';
  }

  get menorData(): string {
    return this.chegadaEm().substring(0, 10);
  }

  valido(): boolean {
    return inteiroPositivo(this.dias) && this.dias! <= 365 && !!this.inicio && this.inicio >= this.menorData
      && (!this.autorizouCid || preenchido(this.codigo)) && !this.salvando;
  }

  protected enviar() {
    return this.documentoService.emitirAtestado({
      atendimentoId: this.atendimentoId(), dias: this.dias!, inicio: this.inicio, cid: this.autorizouCid ? this.codigo.trim() : null,
      observacao: this.observacao.trim() || null,
    });
  }
}
