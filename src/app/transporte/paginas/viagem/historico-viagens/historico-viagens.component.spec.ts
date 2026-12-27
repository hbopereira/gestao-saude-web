import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { HistoricoViagensComponent } from './historico-viagens.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const VAN = { id: 1, placa: 'ABC1D23', modelo: 'Van', tipo: 'VAN', capacidade: 15, ativo: true };
const VIAGEM = {
  id: 7, veiculo: VAN, motorista: { id: 3, nome: 'João', telefone: null }, destino: 'Londrina', passageiros: 10,
  saidaPrevista: '2020-01-10T07:00:00', retornoPrevisto: '2020-01-10T12:00:00', observacao: null, status: 'AGENDADA',
  saidaEm: null, kmSaida: null, pedidoHospital: false, chegouDestinoEm: null, retornoEm: null, kmRetorno: null, ocorrencia: null, motivoCancelamento: null, usuario: { id: 1, nome: 'Ana' },
};

describe('HistoricoViagensComponent', () => {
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

  const doDia = () => http.expectOne((r) => r.url === '/api/viagens' && r.params.get('emAberto') === 'true');

  it('o histórico abre com todas e é só para consulta; pelo painel, só as abertas', () => {
    preparar();
    const fixture = TestBed.createComponent(HistoricoViagensComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/viagens' && r.params.get('emAberto') === 'false')
      .flush(pagina([VIAGEM, { ...VIAGEM, id: 8, status: 'CONCLUIDA', kmSaida: 100, kmRetorno: 250 }]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const acoes = [...fixture.nativeElement.querySelectorAll('tbody .btn')].map((b) => b.textContent.trim());
    expect(acoes).toEqual(['Lista do motorista', 'Abrir na agenda', 'Lista do motorista']);
    expect(fixture.nativeElement.querySelector('tbody a').getAttribute('href')).toBe('/transporte/agenda?dia=2020-01-10&veiculo=1');
    expect(fixture.nativeElement.textContent).toContain('150 km rodados');

    TestBed.resetTestingModule();
    preparar({ abertas: 'true' });
    TestBed.createComponent(HistoricoViagensComponent).detectChanges();
    doDia().flush(pagina([]));
  });
});
