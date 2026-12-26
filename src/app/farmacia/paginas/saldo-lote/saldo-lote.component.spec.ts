import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Lote } from '../../model/lote';
import { SaldoLoteComponent } from './saldo-lote.component';

const LISTA_VAZIA = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

function dataDaqui(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toLocaleDateString('sv-SE');
}

function lote(dias: number, quantidade = 10): Lote {
  return {
    id: 1, produto: { id: 1, nome: 'Gaze', concentracao: null, tipo: 'INSUMO', listaControle: null },
    unidadeSaude: { id: 1, nome: 'UBS' }, numero: 'A1', validade: dataDaqui(dias), quantidade,
  };
}

describe('SaldoLoteComponent', () => {
  let component: SaldoLoteComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaldoLoteComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SaldoLoteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.match(() => true).forEach((r) => r.flush(LISTA_VAZIA));
  });

  afterEach(() => http.verify());

  it('deve indicar vencido, vencimento próximo e sem saldo', () => {
    expect(component.alerta(lote(-1))?.texto).toBe('Vencido');
    expect(component.alerta(lote(0))?.texto).toBe('Vence hoje');
    expect(component.alerta(lote(10))?.texto).toBe('Vence em 10 dias');
    expect(component.alerta(lote(200, 0))?.texto).toBe('Sem saldo');
    expect(component.alerta(lote(200))).toBeNull();
  });

  it('deve enviar só os filtros escolhidos', () => {
    component.filtroUnidadeId = 3;
    component.filtrar();

    const requisicao = http.expectOne((r) => r.url === '/api/lotes');
    expect(requisicao.request.params.get('unidadeSaudeId')).toBe('3');
    expect(requisicao.request.params.has('produtoId')).toBe(false);
    requisicao.flush(LISTA_VAZIA);
  });
});
