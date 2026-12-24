import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { ToastComponent } from './toast.component';
import { ToastService } from './toast.service';

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('o de sucesso some sozinho e o de erro espera ser fechado', () => {
    const fixture = TestBed.createComponent(ToastComponent);
    const servico = TestBed.inject(ToastService);
    const textos = () => {
      fixture.detectChanges();
      return [...fixture.nativeElement.querySelectorAll('.toast')].map((t: Element) => t.textContent!.trim());
    };
    servico.sucesso('Primeiro');
    servico.sucesso('Produto cadastrado.');
    servico.erro('Falhou');
    expect(textos()).toEqual(['Produto cadastrado.', 'Falhou']);

    vi.advanceTimersByTime(ToastService.DURACAO);
    expect(textos()).toEqual(['Falhou']);
    fixture.nativeElement.querySelector('.btn-close').click();
    expect(textos()).toEqual([]);
  });
});
