import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { TransferenciaComponent } from './transferencia.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

const LOTE = {
  id: 12, numero: 'A1', validade: '2090-01-01', quantidade: 20, unidadeSaude: { id: 3 },
  produto: { id: 1, nome: 'Losartana', concentracao: '50 mg', tipo: 'MEDICAMENTO' },
} as never;

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('TransferenciaComponent', () => {
  let component: TransferenciaComponent;
  let fixture: ComponentFixture<TransferenciaComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferenciaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TransferenciaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));
  });

  afterEach(() => http.verify());

  it('deve recusar destino igual à origem e enviar no formato da API', () => {
    component.origemId = 3;
    component.destinoId = 3;
    component.itens = [{ lote: LOTE, quantidade: 5, diasTratamento: null }];
    expect(component.formValido()).toBe(false);
    component.destinoId = 4;
    component.enviar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/transferencias' });
    expect(requisicao.request.body).toEqual({ origemId: 3, destinoId: 4, observacao: null, itens: [{ loteId: 12, quantidade: 5 }] });
    requisicao.flush({ destino: { nome: 'Posto Rural' } });
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));
    expect(toast()).toContain('Posto Rural');
    expect(component.itens).toEqual([]);
  });

  it('deve pedir confirmação antes de receber e mostrar o erro da API', () => {
    component.transferencias.carregar();
    http.expectOne((r) => r.method === 'GET').flush(pagina([{
      id: 7, origem: { nome: 'UBS' }, destino: { nome: 'Posto Rural' }, status: 'ENVIADA', dataEnvio: '2026-12-01T10:00:00',
      enviadaPor: { nome: 'Ana' }, itens: [{ id: 1, lote: LOTE, quantidade: 5 }],
    }]));
    const clicar = (texto: string) => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      const botoes = [...fixture.nativeElement.querySelectorAll('tbody button')] as HTMLButtonElement[];
      botoes.find((b) => b.textContent?.includes(texto))!.click();
    };
    clicar('Receber');
    clicar('Sim, receber');
    http.expectOne('/api/transferencias/7/recebimento')
      .flush({ detail: 'Esta transferência já foi recebida' }, { status: 409, statusText: 'Conflict' });
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));
    expect(toast()).toBe('Esta transferência já foi recebida');
  });
});
