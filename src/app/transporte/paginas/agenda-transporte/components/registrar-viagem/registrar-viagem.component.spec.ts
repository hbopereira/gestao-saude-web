import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ViagensDiaComponent } from '../viagens-dia/viagens-dia.component';
import { RegistrarViagemComponent } from './registrar-viagem.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const VAN = { id: 1, placa: 'ABC1D23', modelo: 'Van', tipo: 'VAN', capacidade: 15, ativo: true };
const VIAGEM = {
  id: 7, veiculo: VAN, motorista: { id: 3, nome: 'João', telefone: null }, destino: 'Londrina', passageiros: 10,
  saidaPrevista: '2020-01-10T07:00:00', retornoPrevisto: '2020-01-10T12:00:00', observacao: null, status: 'AGENDADA',
  saidaEm: null, kmSaida: null, pedidoHospital: false, chegouDestinoEm: null, retornoEm: null, kmRetorno: null, ocorrencia: null, motivoCancelamento: null, usuario: { id: 1, nome: 'Ana' },
};

describe('RegistrarViagemComponent', () => {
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

  it('só libera a saída a partir do dia marcado', () => {
    preparar();
    const dia = (dias: number) => {
      const d = new Date();
      d.setDate(d.getDate() + dias);
      return d.toLocaleDateString('sv-SE');
    };
    const tabela = TestBed.createComponent(ViagensDiaComponent).componentInstance;
    expect([1, 0, -1].map((d) => tabela.chegouODia({ ...VIAGEM, saidaPrevista: `${dia(d)}T23:59:00` }))).toEqual([false, true, true]);

    // Na janela, a data também não pode voltar para antes do dia marcado
    const fixture = TestBed.createComponent(RegistrarViagemComponent);
    fixture.componentRef.setInput('viagem', { ...VIAGEM, saidaPrevista: `${dia(0)}T23:59:00` });
    fixture.detectChanges();
    const tela = fixture.componentInstance;
    expect(tela.valido()).toBe(true);
    tela.quando = `${dia(-1)}T10:00`;
    expect(tela.valido()).toBe(false);
  });

  it('deve registrar a saída com a hora', () => {
    preparar();
    const fixture = TestBed.createComponent(RegistrarViagemComponent);
    fixture.componentRef.setInput('viagem', VIAGEM);
    fixture.detectChanges();
    const tela = fixture.componentInstance;
    Object.assign(tela, { quando: '2020-01-10T07:10' });
    tela.registrar();
    const requisicao = http.expectOne('/api/viagens/7/saida');
    expect(requisicao.request.body).toEqual({ quando: '2020-01-10T07:10' });
    requisicao.flush(VIAGEM);
  });
});
