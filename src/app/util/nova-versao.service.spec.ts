import { TestBed } from '@angular/core/testing';
import { NavigationError } from '@angular/router';

import { ToastService } from '../templates/toast/toast.service';
import { NovaVersaoService } from './nova-versao.service';

const falha = (mensagem: string) => new NavigationError(1, '/farmacia/saldo', new TypeError(mensagem));
const SEM_ARQUIVO = 'Failed to fetch dynamically imported module: https://site/chunk-ABC.js';

describe('NovaVersaoService', () => {
  let servico: NovaVersaoService;
  let destinos: string[];
  const site = (resposta: () => Promise<unknown>) => vi.stubGlobal('fetch', vi.fn(resposta));
  const erros = () => TestBed.inject(ToastService).mensagens().map((m) => m.texto);

  beforeEach(() => {
    sessionStorage.clear();
    servico = TestBed.inject(NovaVersaoService);
    destinos = [];
    vi.spyOn(servico as unknown as { recarregarEm: (url: string) => void }, 'recarregarEm').mockImplementation((url) => destinos.push(url));
    site(() => Promise.resolve({ ok: true }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it.each([SEM_ARQUIVO, 'error loading dynamically imported module: x', 'Importing a module script failed.'])(
    'recarrega na tela pedida quando o arquivo dela não existe mais: %s', async (mensagem) => {
      await servico.tratar(falha(mensagem));
      expect(destinos).toEqual(['/farmacia/saldo']);
      expect(erros()).toEqual([]);
    });

  it('não fica recarregando se a tela falhar de novo em seguida', async () => {
    await servico.tratar(falha(SEM_ARQUIVO));
    await servico.tratar(falha(SEM_ARQUIVO));
    expect(destinos).toHaveLength(1);
    expect(erros()[0]).toContain('Tente de novo em instantes');
  });

  it('sem internet avisa e mantém o sistema aberto', async () => {
    site(() => Promise.reject(new TypeError('Failed to fetch')));
    await servico.tratar(falha(SEM_ARQUIVO));
    expect(destinos).toEqual([]);
    expect(erros()[0]).toContain('Confira a internet');
  });

  it('não mexe em erro que não é de arquivo', async () => {
    await servico.tratar(falha('Cannot read properties of null'));
    expect(destinos).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});
