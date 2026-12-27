import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { VeiculoComponent } from './veiculo.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const CARRO = { id: 2, placa: 'ABC1234', modelo: 'Cronos', tipo: 'CARRO', capacidade: 4, ativo: true };

describe('VeiculoComponent', () => {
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

  it('só salva o veículo com a placa certa', () => {
    preparar();
    const veiculo = TestBed.createComponent(VeiculoComponent);
    veiculo.detectChanges();
    http.expectOne((r) => r.url === '/api/veiculos').flush(pagina([CARRO]));
    veiculo.componentInstance.novo = { placa: 'abc-12', modelo: 'Van', tipo: 'VAN', capacidade: 15 };
    expect(veiculo.componentInstance.formValido()).toBe(false);
    veiculo.componentInstance.novo.placa = 'abc-1234';
    expect(veiculo.componentInstance.formValido()).toBe(true);
  });
});
