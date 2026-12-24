import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

import { MascaraDirective } from './mascara.directive';
import { Mascara, aplicarMascara } from './mascaras';

@Component({
  imports: [FormsModule, MascaraDirective],
  template: '<input appMascara="cpf" [(ngModel)]="cpf">',
})
class TelaTeste {
  cpf = '';
}

describe('Máscaras', () => {
  it('formata cada tipo de campo', () => {
    const casos: [Mascara, string, string][] = [
      ['cpf', '11144477735', '111.444.777-35'],
      ['cpf', '1114', '111.4'],
      ['cpf', '111.', '111'],
      ['cnpj', '11222333000181', '11.222.333/0001-81'],
      ['cnpj', '12abc34501de35', '12.ABC.345/01DE-35'],
      ['cns', '700000000000005', '700 0000 0000 0005'],
      ['telefone', '4333330000', '(43) 3333-0000'],
      ['telefone', '43999990000', '(43) 99999-0000'],
      ['telefone', '+55 43 99999-0000', '(43) 99999-0000'],
      ['telefone', '08001234567', '0800 123 4567'],
      ['telefone', 'abc', ''],
      ['placa', 'abc1234', 'ABC-1234'],
      ['placa', 'abc1d23', 'ABC1D23'],
      ['cnes', '12345678', '1234567'],
      ['cnh', '123.456.789-01', '12345678901'],
      ['catmat', 'br', 'BR'],
      ['catmat', '0342320', 'BR0342320'],
      ['catmat', 'br0342320u', 'BR0342320U'],
      ['catmat', 'BR0342320U0041', 'BR0342320U0041'],
      ['cbo', '225125', '2251-25'],
      ['procedimento', '0303140151', '03.03.14.015-1'],
      ['numeroNota', '000.123.456', '000123456'],
    ];
    for (const [mascara, digitado, esperado] of casos) {
      expect(aplicarMascara(mascara, digitado)).toBe(esperado);
    }
  });

  it('formata ao digitar, guarda o valor e mantém o cursor no lugar', async () => {
    const fixture = TestBed.createComponent(TelaTeste);
    fixture.detectChanges();
    await fixture.whenStable();
    const campo: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const digitar = (valor: string, cursor = valor.length) => {
      campo.value = valor;
      campo.setSelectionRange(cursor, cursor);
      campo.dispatchEvent(new Event('input'));
    };
    digitar('11144477735');
    expect(campo.value).toBe('111.444.777-35');
    expect(fixture.componentInstance.cpf).toBe('111.444.777-35');
    expect(campo.getAttribute('inputmode')).toBe('numeric');

    // Apagou um número do meio: o cursor não pula para o fim
    digitar('111.44.777-35', 5);
    expect(campo.value).toBe('111.447.773-5');
    expect(campo.selectionStart).toBe(5);
  });
});
