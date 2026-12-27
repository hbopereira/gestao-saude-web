import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../janela/janela.component';
import { preenchido } from '../../util/validacoes';

// Janela que confirma e pede o motivo: estornos, cancelamentos e conclusão de inventário
@Component({
  selector: 'app-estorno',
  imports: [FormsModule, JanelaComponent, NgIf],
  templateUrl: './estorno.component.html',
})
export class EstornoComponent implements AfterViewInit {
  titulo = input.required<string>();
  // O que será estornado e o efeito no saldo
  descricao = input.required<string>();
  rotuloMotivo = input('Motivo do estorno');
  acao = input('Estornar');
  motivoObrigatorio = input(true);
  salvando = input(false);
  erro = input('');

  confirmar = output<string>();
  cancelar = output<void>();

  motivo = '';

  private campoMotivo = viewChild.required<ElementRef<HTMLTextAreaElement>>('campoMotivo');

  ngAfterViewInit(): void {
    this.campoMotivo().nativeElement.focus();
  }

  valido(): boolean {
    return (!this.motivoObrigatorio() || preenchido(this.motivo)) && !this.salvando();
  }

  enviar(): void {
    if (this.valido()) {
      this.confirmar.emit(this.motivo.trim());
    }
  }

  fechar(): void {
    if (!this.salvando()) {
      this.cancelar.emit();
    }
  }
}
