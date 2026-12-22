import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ItensLoteComponent } from './itens-lote.component';

describe('ItensLoteComponent', () => {
  it('sugere o lote que vence primeiro, ignora vencido e não repete o já adicionado', () => {
    TestBed.configureTestingModule({
      imports: [ItensLoteComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture: ComponentFixture<ItensLoteComponent> = TestBed.createComponent(ItensLoteComponent);
    fixture.componentRef.setInput('unidadeId', 3);
    fixture.componentRef.setInput('itens', []);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    const lote = (id: number, validade: string) => ({ id, numero: 'L' + id, validade, quantidade: 10, produto: { id: 1 } });
    const responder = () => http.expectOne((r) => r.url === '/api/lotes').flush({
      content: [lote(1, '2020-01-01'), lote(2, '2090-01-01'), lote(3, '2091-01-01')],
      page: { size: 50, number: 0, totalElements: 3, totalPages: 1 },
    });

    c.produtoId = 1;
    c.carregarLotes();
    responder();
    expect(c.loteId).toBe(2);
    c.quantidade = 11;
    expect(c.valido()).toBe(false);
    c.quantidade = 10;
    c.adicionar();
    expect(c.itens().map((i) => i.lote.id)).toEqual([2]);
    expect(c.pendente).toBe(false);

    c.produtoId = 1;
    c.carregarLotes();
    responder();
    expect(c.lotes.map((l) => l.id)).toEqual([3]);
    http.verify();
  });
});
