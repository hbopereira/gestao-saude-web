import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

import { CamposComErro, camposComErro, textoErro } from '../../util/erros';
import { MascaraDirective } from '../mascara/mascara.directive';
import { ErroCampoDirective } from './erro-campo.directive';

@Component({
  imports: [ErroCampoDirective, FormsModule, MascaraDirective],
  template: `<input [appErroCampo]="campos['placa']" appMascara="placa" [(ngModel)]="placa">`,
})
class TelaTeste {
  campos: CamposComErro = {};
  placa = 'ABC-1234';
}

describe('Erros da API', () => {
  let tela: ComponentFixture<TelaTeste>;
  const campo = () => tela.nativeElement.querySelector('input') as HTMLInputElement;
  const aviso = () => tela.nativeElement.querySelector('.erro-campo') as HTMLElement | null;
  const recusar = (campos: CamposComErro) => {
    tela.componentInstance.campos = campos;
    tela.changeDetectorRef.markForCheck();
    tela.detectChanges();
  };

  beforeEach(() => {
    tela = TestBed.createComponent(TelaTeste);
    tela.detectChanges();
  });

  it('marca o campo recusado e limpa quando a pessoa corrige', () => {
    expect(aviso()).toBeNull();

    recusar({ placa: 'Já existe um veículo com esta placa' });
    expect(aviso()?.textContent).toBe('Já existe um veículo com esta placa');
    expect(campo().classList.contains('campo-recusado')).toBe(true);
    expect(campo().getAttribute('aria-describedby')).toBe(aviso()!.id);

    campo().value = 'abc1235';
    campo().dispatchEvent(new Event('input'));
    expect(aviso()).toBeNull();
    expect(campo().classList.contains('campo-recusado')).toBe(false);
    expect(campo().hasAttribute('aria-invalid')).toBe(false);
  });

  it('marca de novo se a API recusar outra vez pelo mesmo motivo', () => {
    recusar({ placa: 'Repetida' });
    campo().dispatchEvent(new Event('input'));
    recusar({});
    recusar({ placa: 'Repetida' });
    expect(tela.nativeElement.querySelectorAll('.erro-campo').length).toBe(1);
  });

  it('lê a mensagem e os campos da resposta, ou avisa que o servidor não respondeu', () => {
    const recusado = new HttpErrorResponse({ status: 409, error: { detail: 'Repetida', campos: { placa: 'Repetida' } } });
    expect(textoErro(recusado)).toBe('Repetida');
    expect(camposComErro(recusado)).toEqual({ placa: 'Repetida' });

    const semServidor = new HttpErrorResponse({ status: 0 });
    expect(textoErro(semServidor)).toContain('Não foi possível acessar o servidor');
    expect(textoErro(semServidor, 'Outra')).toBe('Outra');
    expect(camposComErro(semServidor)).toEqual({});
  });
});
