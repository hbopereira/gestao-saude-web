import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AgendarViagemComponent } from './agendar-viagem.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const VAN = { id: 1, placa: 'ABC1D23', modelo: 'Van', tipo: 'VAN', capacidade: 15, ativo: true };
const CARRO = { id: 2, placa: 'ABC1234', modelo: 'Cronos', tipo: 'CARRO', capacidade: 4, ativo: true };
const VIAGEM = {
  id: 7, veiculo: VAN, motorista: { id: 3, nome: 'João', telefone: null }, destino: 'Londrina', passageiros: 10,
  saidaPrevista: '2020-01-10T07:00:00', retornoPrevisto: '2020-01-10T12:00:00', observacao: null, status: 'AGENDADA',
  saidaEm: null, kmSaida: null, pedidoHospital: false, chegouDestinoEm: null, retornoEm: null, kmRetorno: null, ocorrencia: null, motivoCancelamento: null, usuario: { id: 1, nome: 'Ana' },
};

describe('AgendarViagemComponent', () => {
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

  function abrirJanela(entradas: object) {
    const fixture = TestBed.createComponent(AgendarViagemComponent);
    Object.entries({ dia: '2090-01-10', ...entradas }).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
    fixture.detectChanges();
    return fixture;
  }
  const doDia = () => http.expectOne((r) => r.url === '/api/viagens' && r.params.get('emAberto') === 'true');

  it('deve agendar com o veículo e o dia vindos da agenda, respeitando a lotação', () => {
    preparar();
    const fixture = abrirJanela({ veiculo: CARRO });
    doDia().flush(pagina([]));
    const tela = fixture.componentInstance;
    const salvas: unknown[] = [];
    tela.salva.subscribe((v) => salvas.push(v));
    expect(tela.nova.saidaPrevista).toBe('2090-01-10T07:00');
    Object.assign(tela.nova, { motoristaId: 3, destino: ' Londrina ', retornoPrevisto: '2090-01-10T06:00', passageiros: 4 });
    expect(tela.formValido()).toBe(false);
    tela.nova.retornoPrevisto = '2090-01-10T12:00';
    expect(tela.formValido()).toBe(true);
    tela.nova.passageiros = 5;
    expect(tela.formValido()).toBe(false);
    tela.nova.passageiros = 4;
    tela.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/viagens' });
    expect(requisicao.request.body).toEqual({
      veiculoId: 2, motoristaId: 3, destino: 'Londrina', saidaPrevista: '2090-01-10T07:00',
      retornoPrevisto: '2090-01-10T12:00', passageiros: 4, observacao: null, pessoas: [],
    });
    // Recusada pela API: a janela continua aberta, com o que foi digitado
    requisicao.flush({ detail: 'Motorista ocupado' }, { status: 409, statusText: 'Conflict' });
    expect(tela.erro).toBe('Motorista ocupado');
    expect(salvas).toEqual([]);
    tela.salvar();
    http.expectOne({ method: 'POST', url: '/api/viagens' }).flush(VIAGEM);
    expect(salvas).toEqual([VIAGEM]);
  });

  it('ao agendar, mostra os horários ocupados e livres do veículo no dia', () => {
    preparar();
    const fixture = abrirJanela({ veiculo: VAN });
    const lista = doDia();
    expect(['veiculoId', 'inicio', 'fim'].map((p) => lista.request.params.get(p))).toEqual(['1', '2090-01-10', '2090-01-10']);
    const as = (id: number, saida: string, retorno: string) =>
      ({ ...VIAGEM, id, saidaPrevista: `2090-01-10T${saida}:00`, retornoPrevisto: `2090-01-10T${retorno}:00` });
    // A API devolve fora de ordem
    lista.flush(pagina([as(8, '14:00', '17:30'), as(7, '07:00', '09:00')]));
    const aviso = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.modal-body .alert')?.textContent.replace(/\s+/g, ' ');
    };
    expect(aviso()).toContain('Este veículo já tem viagem neste dia. Livre depois das 17:30.');
    const horarios = [...fixture.nativeElement.querySelectorAll('.alert div')].map((l) => l.textContent.trim());
    expect(horarios).toEqual(['07:00 às 09:00: Londrina', '09:00 às 14:00: livre', '14:00 às 17:30: Londrina']);
    const tela = fixture.componentInstance;
    tela.nova.saidaPrevista = '2090-01-10T08:00';
    tela.nova.retornoPrevisto = '2090-01-10T10:00';
    expect(aviso()).toContain('Este horário já está ocupado.');
    tela.nova.saidaPrevista = '2090-01-10T09:00';
    expect(aviso()).not.toContain('Este horário já está ocupado.');
    // Mudar só a hora não consulta de novo; mudar o dia, sim
    tela.conferirOcupacao();
    tela.nova.saidaPrevista = '2090-01-11T09:00';
    tela.conferirOcupacao();
    doDia().flush(pagina([]));
    expect(aviso()).toBeUndefined();
  });

  it('ao alterar, a lista de pessoas define o total, com os acompanhantes', () => {
    preparar();
    const maria = { nome: 'Maria', localPartida: 'Residência', destino: 'Hospital Bom Jesus', acompanhante: true };
    const tela = abrirJanela({ viagem: { ...VIAGEM, veiculo: CARRO } }).componentInstance;
    // O formulário espera os nomes, para não salvar sem eles
    expect(tela.pronto).toBe(false);
    http.expectOne('/api/viagens/7/pessoas').flush([maria]);
    // A própria viagem não conta como horário ocupado
    doDia().flush(pagina([VIAGEM]));
    expect(tela.ocupacao).toBeNull();
    expect(tela.total()).toBe(2);
    tela.adicionarPessoa();
    expect(tela.nova.pessoas[1].destino).toBe('Hospital Bom Jesus');
    expect(tela.formValido()).toBe(false);
    Object.assign(tela.nova.pessoas[1], { nome: ' José ', localPartida: 'Hospital', acompanhante: true });
    expect(tela.formValido()).toBe(true);
    tela.adicionarPessoa();
    Object.assign(tela.nova.pessoas[2], { nome: 'Ana', localPartida: 'Hospital' });
    expect(tela.lotado()).toBe(true);
    tela.removerPessoa(2);
    tela.salvar();
    const requisicao = http.expectOne({ method: 'PUT', url: '/api/viagens/7' });
    expect(requisicao.request.body.passageiros).toBe(4);
    expect(requisicao.request.body.pessoas[1].nome).toBe('José');
    requisicao.flush(VIAGEM);
  });
});
