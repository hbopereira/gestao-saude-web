import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ToastService } from '../../../templates/toast/toast.service';
import { SaidaEstoqueComponent } from './saida-estoque.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

function dataDaqui(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toLocaleDateString('sv-SE');
}

// O servidor já devolve só lotes com saldo (comSaldo=true)
const LOTES = [
  { id: 10, numero: 'V0', validade: dataDaqui(-1), quantidade: 5, produto: { id: 1 }, unidadeSaude: { id: 3 } },
  { id: 12, numero: 'A1', validade: dataDaqui(60), quantidade: 20, produto: { id: 1 }, unidadeSaude: { id: 3 } },
];

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('SaidaEstoqueComponent', () => {
  let component: SaidaEstoqueComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SaidaEstoqueComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SaidaEstoqueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.match(() => true).forEach((r) => r.flush(pagina([])));

    component.novaSaida.unidadeSaudeId = 3;
    component.novaSaida.produtoId = 1;
    component.carregarLotes();
    const lotes = http.expectOne((r) => r.url === '/api/lotes');
    expect(lotes.request.params.get('comSaldo')).toBe('true');
    lotes.flush(pagina(LOTES));
  });

  afterEach(() => http.verify());

  it('deve pedir só lotes com saldo e sugerir o primeiro na validade', () => {
    expect(component.lotes.map((l) => l.id)).toEqual([10, 12]);
    expect(component.novaSaida.loteId).toBe(12);
  });

  it('deve bloquear quantidade acima do saldo e lote vencido fora de descarte', () => {
    component.novaSaida.quantidade = 21;
    expect(component.problema()).toContain('maior que o saldo');
    expect(component.formValido()).toBe(false);

    component.novaSaida.loteId = 10;
    component.novaSaida.quantidade = 1;
    expect(component.problema()).toContain('Lote vencido');
    component.novaSaida.tipo = 'VENCIMENTO';
    expect(component.formValido()).toBe(true);
  });

  it('deve exigir motivo na perda e enviar no formato da API', () => {
    component.novaSaida.tipo = 'PERDA';
    component.novaSaida.quantidade = 2;
    expect(component.formValido()).toBe(false);
    component.novaSaida.observacao = ' Frasco quebrado ';
    component.salvarSaida();

    const requisicao = http.expectOne({ method: 'POST', url: '/api/saidas-estoque' });
    expect(requisicao.request.body).toEqual({ lote: { id: 12 }, tipo: 'PERDA', quantidade: 2, observacao: 'Frasco quebrado' });
    requisicao.flush({ lote: { numero: 'A1', quantidade: 18 } });
    http.expectOne((r) => r.url === '/api/lotes').flush(pagina(LOTES));
    http.expectOne((r) => r.url === '/api/saidas-estoque').flush(pagina([]));

    expect(toast()).toBe('Saída registrada. Saldo do lote A1: 18.');
    expect(component.novaSaida.tipo).toBe('PERDA');
    expect(component.novaSaida.produtoId).toBe(1);
  });

  it('deve estornar com motivo e mostrar o erro da API na janela', () => {
    const lote = { id: 12, numero: 'A1', validade: '2030-12-31', quantidade: 20, produto: { id: 1 }, unidadeSaude: { id: 3 } };
    component.abrirEstorno({ id: 7, lote, quantidade: 5 } as never);

    component.confirmarEstorno('Lote errado');
    http.expectOne('/api/saidas-estoque/7/estorno')
      .flush({ detail: 'Já foi estornada' }, { status: 409, statusText: 'Conflict' });
    expect(component.erroEstorno).toBe('Já foi estornada');
    expect(component.estornando).not.toBeNull();

    component.confirmarEstorno('Lote errado');
    const requisicao = http.expectOne('/api/saidas-estoque/7/estorno');
    expect(requisicao.request.body).toEqual({ motivo: 'Lote errado' });
    requisicao.flush({ lote });
    http.match((r) => r.method === 'GET').forEach((r) => r.flush(pagina([])));
    expect(toast()).toBe('Saída estornada. Saldo do lote A1: 20.');
    expect(component.estornando).toBeNull();
  });
});
