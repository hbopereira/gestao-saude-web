import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToastService } from '../../../templates/toast/toast.service';
import { ProdutoComponent } from './produto.component';

const LISTA_VAZIA = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('ProdutoComponent', () => {
  let fixture: ComponentFixture<ProdutoComponent>;
  let component: ProdutoComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProdutoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProdutoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/produtos' && r.method === 'GET').flush(LISTA_VAZIA);
  });

  afterEach(() => http.verify());

  it('deve exigir os dados de medicamento', () => {
    component.novoProduto = { ...component.novoProduto, tipo: 'MEDICAMENTO', nome: 'Dipirona', estoqueMinimo: 10 };
    expect(component.formValido()).toBe(false);

    component.novoProduto = {
      ...component.novoProduto,
      principioAtivo: 'Dipirona',
      concentracao: '500 mg',
      formaFarmaceutica: 'COMPRIMIDO',
    };
    expect(component.formValido()).toBe(true);
  });

  it('deve recusar estoque mínimo negativo ou com casas decimais', () => {
    component.novoProduto = { ...component.novoProduto, tipo: 'INSUMO', nome: 'Seringa', estoqueMinimo: -1 };
    expect(component.formValido()).toBe(false);
    component.novoProduto.estoqueMinimo = 1.5;
    expect(component.formValido()).toBe(false);
  });

  it('deve enviar insumo sem os dados de medicamento', () => {
    component.novoProduto = {
      ...component.novoProduto,
      tipo: 'INSUMO',
      nome: 'Seringa',
      concentracao: '500 mg',
      listaControle: 'C1',
      codigoCatmat: ' br0123456 ',
      estoqueMinimo: 5,
    };
    component.salvarProduto();

    const requisicao = http.expectOne({ method: 'POST', url: '/api/produtos' });
    expect(requisicao.request.body).toEqual({
      tipo: 'INSUMO',
      nome: 'Seringa',
      principioAtivo: null,
      concentracao: null,
      formaFarmaceutica: null,
      listaControle: null,
      prazoReceita: null,
      codigoCatmat: 'BR0123456',
      componenteBnafar: null,
      estoqueMinimo: 5,
    });
    requisicao.flush({});
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
    expect(toast()).toBe('Produto cadastrado.');
  });

  it('deve recusar código CATMAT fora do formato', () => {
    component.novoProduto = { ...component.novoProduto, tipo: 'INSUMO', nome: 'Seringa', estoqueMinimo: 5 };
    expect(component.formValido()).toBe(true);
    component.novoProduto.codigoCatmat = '123';
    expect(component.formValido()).toBe(false);
    component.novoProduto.codigoCatmat = 'BR0342320U0041';
    expect(component.formValido()).toBe(true);
  });

  it('deve atualizar o produto em edição e voltar ao formulário vazio', () => {
    component.editarProduto({
      id: 7,
      tipo: 'INSUMO',
      nome: 'Luva',
      principioAtivo: null,
      concentracao: null,
      formaFarmaceutica: null,
      estoqueMinimo: 3,
      ativo: true,
    });
    component.salvarProduto();

    http.expectOne({ method: 'PUT', url: '/api/produtos/7' }).flush({});
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
    expect(component.editandoId).toBeNull();
    expect(component.novoProduto.nome).toBe('');
  });

  it('deve mostrar a mensagem de erro da API', () => {
    component.novoProduto = { ...component.novoProduto, tipo: 'INSUMO', nome: 'Seringa', estoqueMinimo: 5 };
    component.salvarProduto();

    http
      .expectOne('/api/produtos')
      .flush({ detail: 'Produto já cadastrado com o id 1' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(toast()).toContain('já cadastrado com o id 1');
  });
});
