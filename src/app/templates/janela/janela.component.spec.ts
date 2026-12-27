import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JanelaComponent } from './janela.component';

@Component({
  imports: [JanelaComponent],
  template: `<app-janela titulo="Pedir exame" [salvando]="salvando" [fecharComEsc]="esc" (fechada)="fechadas = fechadas + 1">
    <p>Conteúdo</p>
    <div class="modal-footer">Botões</div>
  </app-janela>`,
})
class TelaComponent {
  salvando = false;
  esc = true;
  fechadas = 0;
}

describe('JanelaComponent', () => {
  let fixture: ComponentFixture<TelaComponent>;
  const achar = (seletor: string) => fixture.nativeElement.querySelector(seletor) as HTMLElement;
  const apertarEsc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  function abrir(valores: Partial<TelaComponent> = {}): TelaComponent {
    fixture = TestBed.createComponent(TelaComponent);
    Object.assign(fixture.componentInstance, valores);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('separa o conteúdo dos botões e nomeia a janela pelo título', () => {
    abrir();
    expect(achar('.modal-body').textContent?.trim()).toBe('Conteúdo');
    expect(achar('.modal-content > .modal-footer').textContent).toBe('Botões');
    expect(achar('.modal-title').textContent).toBe('Pedir exame');
    expect(achar('.modal').getAttribute('aria-labelledby')).toBe(achar('.modal-title').id);
  });

  it('fecha pelo botão e pelo Esc', () => {
    const tela = abrir();
    achar('.btn-close').click();
    apertarEsc();
    expect(tela.fechadas).toBe(2);
  });

  it('não fecha enquanto salva', () => {
    const tela = abrir({ salvando: true });
    achar('.btn-close').click();
    apertarEsc();
    expect(tela.fechadas).toBe(0);
  });

  it('com o Esc desligado fecha só pelo botão', () => {
    const tela = abrir({ esc: false });
    apertarEsc();
    expect(tela.fechadas).toBe(0);
    achar('.btn-close').click();
    expect(tela.fechadas).toBe(1);
  });
});
