import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { FornecedorComponent } from './fornecedor.component';

const LISTA_VAZIA = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

describe('FornecedorComponent', () => {
  let component: FornecedorComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FornecedorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(FornecedorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
  });

  afterEach(() => http.verify());

  it('deve exigir CNPJ válido e e-mail válido quando informado', () => {
    component.novoFornecedor = {
      razaoSocial: 'Distribuidora',
      nomeFantasia: '',
      cnpj: '11.222.333/0001-82',
      telefone: '',
      email: '',
    };
    expect(component.formValido()).toBe(false);

    component.novoFornecedor.cnpj = '11.222.333/0001-81';
    expect(component.formValido()).toBe(true);

    component.novoFornecedor.email = 'contato';
    expect(component.formValido()).toBe(false);
  });

  it('deve enviar campos opcionais vazios como nulo', () => {
    component.novoFornecedor = {
      razaoSocial: 'Distribuidora',
      nomeFantasia: ' ',
      cnpj: '11.222.333/0001-81',
      telefone: '',
      email: '',
    };
    component.salvarFornecedor();

    const requisicao = http.expectOne({ method: 'POST', url: '/api/fornecedores' });
    expect(requisicao.request.body).toEqual({
      razaoSocial: 'Distribuidora',
      nomeFantasia: null,
      cnpj: '11.222.333/0001-81',
      telefone: null,
      email: null,
    });
    requisicao.flush({});
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
  });
});
