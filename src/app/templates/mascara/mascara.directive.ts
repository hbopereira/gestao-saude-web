import { Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

import { Mascara, aplicarMascara, soNumeros } from './mascaras';

// Formata o campo enquanto a pessoa digita. Uso: <input appMascara="cnpj" [(ngModel)]="...">
@Directive({
  selector: 'input[appMascara]',
  host: {
    '[attr.inputmode]': 'teclado()',
    '(input)': 'formatar($event)',
    '(compositionend)': 'formatar()',
  },
})
export class MascaraDirective {
  appMascara = input.required<Mascara>();

  private campo: HTMLInputElement = inject(ElementRef).nativeElement;
  private controle = inject(NgControl);

  teclado(): string | null {
    return soNumeros(this.appMascara()) ? 'numeric' : null;
  }

  formatar(evento?: Event): void {
    // Teclados de celular montam a palavra aos poucos; mexer no meio repetiria letras
    if ((evento as InputEvent | undefined)?.isComposing) {
      return;
    }
    const digitado = this.campo.value;
    const valor = aplicarMascara(this.appMascara(), digitado);
    if (valor === digitado) {
      return;
    }
    const cursor = this.campo.selectionStart ?? digitado.length;
    const antes = this.contar(digitado.substring(0, cursor));
    this.controle.control!.setValue(valor);
    const posicao = cursor === digitado.length ? valor.length : this.posicaoApos(valor, antes);
    this.campo.setSelectionRange(posicao, posicao);
  }

  // O cursor fica depois dos mesmos caracteres, sem contar a pontuação
  private posicaoApos(valor: string, quantidade: number): number {
    let posicao = 0;
    while (posicao < valor.length && this.contar(valor.substring(0, posicao)) < quantidade) {
      posicao++;
    }
    return posicao;
  }

  private contar(texto: string): number {
    return texto.replace(/[^0-9a-z]/gi, '').length;
  }
}
