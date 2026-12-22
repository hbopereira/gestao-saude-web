import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PendenciaBnafar } from '../../model/bnafar';
import { BnafarComponent } from './bnafar.component';

describe('BnafarComponent', () => {
  let component: BnafarComponent;
  let http: HttpTestingController;
  const lote: PendenciaBnafar = { cadastro: 'LOTE', id: 12, descricao: 'Dipirona, lote A', faltando: ['valor unitário', 'CNPJ do fabricante'] };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BnafarComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(BnafarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    responder([lote]);
  });

  afterEach(() => http.verify());

  function responder(pendencias: PendenciaBnafar[]) {
    const requisicao = http.expectOne((r) => r.url === '/api/bnafar/posicao-estoque/conferencia');
    expect(requisicao.request.params.get('data')).toBe(component.data);
    requisicao.flush({ data: component.data, codigoIbge: '410855', lotesProntos: 0, lotesPendentes: pendencias.length, pendencias });
  }

  it('começa pelo dia anterior e completa o lote', () => {
    expect(component.data < component.hoje).toBe(true);
    component.completar(lote);
    expect(component.dadosValidos()).toBe(false);
    component.dados = { valorUnitario: 0.15, cnpjFabricante: '11.222.333/0001-82' };
    expect(component.dadosValidos()).toBe(false);
    component.dados.cnpjFabricante = '11.222.333/0001-81';
    component.salvarLote();
    const requisicao = http.expectOne({ method: 'PUT', url: '/api/lotes/12/dados' });
    expect(requisicao.request.body).toEqual({ valorUnitario: 0.15, cnpjFabricante: '11222333000181' });
    requisicao.flush({});
    responder([]);
    expect(component.lote).toBeNull();
    expect(component.conferencia?.pendencias).toEqual([]);
  });
});
