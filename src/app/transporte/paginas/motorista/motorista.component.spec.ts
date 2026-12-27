import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { MotoristaComponent } from './motorista.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});

describe('MotoristaComponent', () => {
  let http: HttpTestingController;
  function preparar(parametros = {}) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(parametros) } } }],
    });
    http = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    http.match((r) => ['/api/pedidos-ambulancia', '/api/avisos-viagem'].includes(r.url)).filter((r) => !r.cancelled).forEach((r) => r.flush({ content: [], page: { size: 5, number: 0, totalElements: 0, totalPages: 0 } }));
    // Atrasadas e nomes da agenda, conferidos no teste dela
    http.match((r) => r.url === '/api/viagens' && r.params.has('emAberto')).filter((r) => !r.cancelled).forEach((r) => r.flush(pagina([])));
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    http.verify();
  });

  it('só salva o motorista com CPF e CNH certos', () => {
    preparar();
    const motorista = TestBed.createComponent(MotoristaComponent);
    motorista.detectChanges();
    http.expectOne((r) => r.url === '/api/motoristas').flush(pagina([]));
    motorista.componentInstance.novo = {
      nome: 'João', cpf: '390.533.447-05', telefone: '', cnh: '123', categoriaCnh: 'D', validadeCnh: '2090-01-01',
    };
    expect(motorista.componentInstance.formValido()).toBe(false);
    motorista.componentInstance.novo.cnh = '00000000001';
    expect(motorista.componentInstance.formValido()).toBe(true);
    motorista.componentInstance.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/motoristas' });
    expect(requisicao.request.body.telefone).toBeNull();
    requisicao.flush({});
    http.expectOne((r) => r.url === '/api/motoristas').flush(pagina([]));
  });
});
