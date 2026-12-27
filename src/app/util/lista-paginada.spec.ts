import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject } from 'rxjs';

import { Pagina } from '../model/pagina';
import { ListaPaginada } from './lista-paginada';

describe('ListaPaginada', () => {
  let respostas: Subject<Pagina<string>>[];
  let paginas: number[];
  let falhas: string[];
  let carregadas: number;
  let lista: ListaPaginada<string>;

  const resposta = (content: string[], totalPages = 3) =>
    ({ content, page: { size: 10, number: 0, totalElements: 25, totalPages } }) as Pagina<string>;

  beforeEach(() => {
    respostas = [];
    paginas = [];
    falhas = [];
    carregadas = 0;
    lista = TestBed.runInInjectionContext(() => new ListaPaginada<string>((pagina) => {
      const nova = new Subject<Pagina<string>>();
      paginas.push(pagina);
      respostas.push(nova);
      return nova;
    }, 10, { aoCarregar: () => carregadas++, aoFalhar: (erro) => falhas.push(erro) }));
  });

  afterEach(() => vi.useRealTimers());

  it('guarda a página que veio', () => {
    lista.ir(1);
    expect(lista.carregando).toBe(true);
    respostas[0].next(resposta(['a']));
    expect([lista.itens, lista.pagina, lista.totalPaginas, lista.totalRegistros, lista.carregando]).toEqual([['a'], 1, 3, 25, false]);
    expect(carregadas).toBe(1);
  });

  it('vale só a última consulta', () => {
    lista.ir(0);
    lista.ir(1);
    respostas[0].next(resposta(['antiga']));
    respostas[1].next(resposta(['nova']));
    expect(lista.itens).toEqual(['nova']);
  });

  it('volta quando a última página esvazia', () => {
    lista.ir(2);
    respostas[0].next(resposta([], 2));
    expect(paginas).toEqual([2, 1]);
    expect(carregadas).toBe(0);
  });

  it('não repete a consulta quando a página vazia ainda existe', () => {
    lista.ir(1);
    respostas[0].next(resposta([], 2));
    expect(paginas).toEqual([1]);
  });

  it('na falha avisa e mantém o que já mostrava', () => {
    lista.ir(0);
    respostas[0].next(resposta(['a']));
    lista.carregar();
    respostas[1].error(new HttpErrorResponse({ status: 500 }));
    expect(lista.itens).toEqual(['a']);
    expect(lista.carregando).toBe(false);
    expect(falhas).toEqual([lista.erro]);
    expect(lista.erro).not.toBe('');
  });

  it('ao digitar busca uma vez só, da primeira página', () => {
    vi.useFakeTimers();
    lista.pagina = 2;
    lista.pesquisar();
    lista.pesquisar();
    expect(paginas).toEqual([]);
    vi.advanceTimersByTime(300);
    expect(paginas).toEqual([0]);
  });

  it('para quando a tela fecha', () => {
    vi.useFakeTimers();
    lista.ir(0);
    lista.pesquisar();
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(300);
    expect(paginas).toEqual([0]);
    expect(respostas[0].observed).toBe(false);
  });
});
