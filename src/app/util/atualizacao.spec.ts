import { DestroyRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { atualizarSempre } from './atualizacao';

describe('atualizarSempre', () => {
  let buscar: ReturnType<typeof vi.fn<() => void>>;
  let escondida: boolean;

  beforeEach(() => {
    vi.useFakeTimers();
    escondida = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => escondida);
    buscar = vi.fn<() => void>();
    atualizarSempre(15_000, TestBed.inject(DestroyRef), buscar);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const esconder = (valor: boolean) => {
    escondida = valor;
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('repete no intervalo e para ao sair da tela', () => {
    vi.advanceTimersByTime(14_999);
    expect(buscar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_001);
    expect(buscar).toHaveBeenCalledTimes(3);
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(60_000);
    expect(buscar).toHaveBeenCalledTimes(3);
  });

  it('não busca com a aba escondida, e busca na hora ao voltar', () => {
    esconder(true);
    vi.advanceTimersByTime(65_000);
    expect(buscar).not.toHaveBeenCalled();
    esconder(false);
    vi.advanceTimersByTime(0);
    expect(buscar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(15_000);
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it('trocar de aba rapidamente não busca antes da vez', () => {
    vi.advanceTimersByTime(5_000);
    esconder(true);
    vi.advanceTimersByTime(3_000);
    esconder(false);
    expect(buscar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(7_000);
    expect(buscar).toHaveBeenCalledTimes(1);
  });
});
