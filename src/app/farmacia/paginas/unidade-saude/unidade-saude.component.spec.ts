import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ToastService } from '../../../templates/toast/toast.service';
import { UnidadeSaudeComponent } from './unidade-saude.component';

const LISTA_VAZIA = { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } };

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('UnidadeSaudeComponent', () => {
  let component: UnidadeSaudeComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnidadeSaudeComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(UnidadeSaudeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
  });

  afterEach(() => http.verify());

  it('deve aceitar unidade sem CNES e recusar CNES com tamanho errado', () => {
    component.novaUnidade = { nome: 'Almoxarifado', cnes: '', tipo: 'ALMOXARIFADO', endereco: 'Rua A, 1' };
    expect(component.formValido()).toBe(true);

    component.novaUnidade.cnes = '123';
    expect(component.formValido()).toBe(false);

    component.novaUnidade.cnes = '1234567';
    expect(component.formValido()).toBe(true);
  });

  it('farmácia satélite exige a unidade em que fica e vai sem CNES', () => {
    component.novaUnidade = { nome: 'Postinho', cnes: '1234567', tipo: 'SATELITE', endereco: 'Rua A, 1' };
    expect(component.formValido()).toBe(false);
    component.novaUnidade.principalId = 3;
    component.salvarUnidade();
    const envio = http.expectOne({ method: 'POST', url: '/api/unidades-saude' });
    expect(envio.request.body).toMatchObject({ principalId: 3, cnes: null });
    envio.flush({});
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
  });

  it('deve enviar CNES vazio como nulo', () => {
    component.novaUnidade = { nome: 'Almoxarifado', cnes: ' ', tipo: 'ALMOXARIFADO', endereco: 'Rua A, 1' };
    component.salvarUnidade();

    const requisicao = http.expectOne({ method: 'POST', url: '/api/unidades-saude' });
    expect(requisicao.request.body.cnes).toBeNull();
    requisicao.flush({});
    http.expectOne((r) => r.method === 'GET').flush(LISTA_VAZIA);
    expect(toast()).toBe('Unidade cadastrada.');
  });
});
