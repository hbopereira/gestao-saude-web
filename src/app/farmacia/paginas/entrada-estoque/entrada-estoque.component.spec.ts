import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { EntradaEstoqueComponent } from './entrada-estoque.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('EntradaEstoqueComponent', () => {
  let component: EntradaEstoqueComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntradaEstoqueComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EntradaEstoqueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    http.expectOne((r) => r.url === '/api/entradas-estoque').flush(pagina([]));
  });

  afterEach(() => http.verify());

  it('deve buscar produtos ativos no servidor, uma página por vez', () => {
    component.buscarProdutos('dipi', 2).subscribe();
    const requisicao = http.expectOne((r) => r.url === '/api/produtos/resumos');
    expect(requisicao.request.params.get('busca')).toBe('dipi');
    expect(requisicao.request.params.get('ativo')).toBe('true');
    expect(requisicao.request.params.get('page')).toBe('2');
    expect(requisicao.request.params.get('size')).toBe('20');
    requisicao.flush(pagina([]));
  });

  it('deve montar a entrada no formato da API e manter unidade e fornecedor', () => {
    component.novaEntrada = {
      produtoId: 1,
      unidadeSaudeId: 3,
      fornecedorId: 4,
      numeroLote: ' A1 ',
      validade: '2030-12-31',
      quantidade: 100,
      valorUnitario: 0.15,
      cnpjFabricante: '11.222.333/0001-81',
    };
    component.salvarEntrada();

    const requisicao = http.expectOne({ method: 'POST', url: '/api/entradas-estoque' });
    expect(requisicao.request.body).toEqual({
      lote: { produto: { id: 1 }, unidadeSaude: { id: 3 }, numero: 'A1', validade: '2030-12-31', cnpjFabricante: '11222333000181' },
      fornecedor: { id: 4 },
      quantidade: 100,
      valorUnitario: 0.15,
    });
    requisicao.flush({ lote: { numero: 'A1', quantidade: 100 } });
    http.expectOne((r) => r.method === 'GET').flush(pagina([]));

    expect(toast()).toBe('Entrada registrada. Saldo do lote A1: 100.');
    expect(component.novaEntrada.unidadeSaudeId).toBe(3);
    expect(component.novaEntrada.produtoId).toBeNull();
  });

  it('deve recusar quantidade zero ou com casas decimais', () => {
    component.novaEntrada = {
      produtoId: 1,
      unidadeSaudeId: 3,
      fornecedorId: 4,
      numeroLote: 'A1',
      validade: '2030-12-31',
      quantidade: 0,
      valorUnitario: null,
      cnpjFabricante: '',
    };
    expect(component.formValido()).toBe(false);
    component.novaEntrada.quantidade = 2.5;
    expect(component.formValido()).toBe(false);
  });

  it('deve estornar com motivo e mostrar o erro da API na janela', () => {
    const lote = { id: 12, numero: 'A1', validade: '2030-12-31', quantidade: 20, produto: { id: 1 }, unidadeSaude: { id: 3 } };
    component.abrirEstorno({ id: 7, lote, quantidade: 5 } as never);

    component.confirmarEstorno('Lote errado');
    http.expectOne('/api/entradas-estoque/7/estorno')
      .flush({ detail: 'Já foi estornada' }, { status: 409, statusText: 'Conflict' });
    expect(component.erroEstorno).toBe('Já foi estornada');
    expect(component.estornando).not.toBeNull();

    component.confirmarEstorno('Lote errado');
    const requisicao = http.expectOne('/api/entradas-estoque/7/estorno');
    expect(requisicao.request.body).toEqual({ motivo: 'Lote errado' });
    requisicao.flush({ lote });
    http.match((r) => r.method === 'GET').forEach((r) => r.flush(pagina([])));
    expect(toast()).toBe('Entrada estornada. Saldo do lote A1: 20.');
    expect(component.estornando).toBeNull();
  });
});
