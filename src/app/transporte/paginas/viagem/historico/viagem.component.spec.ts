import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { semanasDoMes } from '../../../../templates/calendario/calendario.component';
import { AgendaTransporteComponent } from '../../agenda-transporte/agenda-transporte.component';
import { ViagensDiaComponent } from '../../agenda-transporte/components/viagens-dia/viagens-dia.component';
import { MotoristaComponent } from '../../motorista/motorista.component';
import { VeiculoComponent } from '../../veiculo/veiculo.component';
import { AgendarViagemComponent } from '../components/agendar-viagem/agendar-viagem.component';
import { RegistrarViagemComponent } from '../components/registrar-viagem/registrar-viagem.component';
import { ViagemComponent } from './viagem.component';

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

describe('Transporte', () => {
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

  it('o histórico abre com todas e é só para consulta; pelo painel, só as abertas', () => {
    preparar();
    const fixture = TestBed.createComponent(ViagemComponent);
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
    TestBed.createComponent(ViagemComponent).detectChanges();
    doDia().flush(pagina([]));
  });

  it('a agenda aberta pelo histórico já vem no dia e no veículo da viagem', () => {
    preparar({ dia: '2020-01-10', veiculo: '1' });
    const fixture = TestBed.createComponent(AgendaTransporteComponent);
    fixture.detectChanges();
    http.expectOne('/api/veiculos/resumos/1').flush(VAN);
    http.expectOne('/api/veiculos/resumos/1').flush(VAN);
    http.expectOne((r) => r.url === '/api/viagens' && !r.params.has('emAberto')).flush(pagina([VIAGEM]));
    expect(fixture.componentInstance.dia).toBe('2020-01-10');
    expect(fixture.componentInstance.linhas.map((l) => [l.veiculo.id, l.viagens.length])).toEqual([[1, 1]]);
  });

  it('passado o horário sem registrar a saída, a viagem fica atrasada sozinha', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-05-10T06:59:40'));
      preparar();
      const fixture = TestBed.createComponent(AgendaTransporteComponent);
      fixture.detectChanges();
      http.expectOne((r) => r.url === '/api/veiculos/resumos').flush(pagina([VAN]));
      http.expectOne((r) => r.url === '/api/viagens' && !r.params.has('emAberto')).flush(pagina([{ ...VIAGEM, saidaPrevista: '2026-05-10T07:00:00', retornoPrevisto: '2026-05-10T12:00:00' }]));
      const linha = () => {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        return fixture.nativeElement.querySelector('table:not(.calendario) tbody tr').textContent;
      };
      expect(linha()).toContain('Agendada');
      expect(linha()).toContain('Livre após 12:00');
      // Vale mesmo sem resposta da API
      vi.advanceTimersByTime(90_000);
      expect(linha()).toContain('Saída atrasada');
      expect(linha()).toContain('Aguardando saída');
      expect(linha()).not.toContain('Agendada');
      expect(fixture.nativeElement.querySelector('.evento').className).toContain('text-bg-danger');
      // O motorista registrou a saída pelo celular: a agenda muda sozinha
      const abertas = (daLista: boolean) => http.match((r) => r.url === '/api/viagens' && r.params.has('emAberto') === daLista).filter((r) => !r.cancelled);
      const saiu = { ...VIAGEM, status: 'EM_ANDAMENTO', saidaPrevista: '2026-05-10T07:00:00', retornoPrevisto: '2026-05-10T12:00:00', saidaEm: '2026-05-10T07:01:00' };
      abertas(false).forEach((r) => r.flush(pagina([saiu])));
      abertas(true).forEach((r) => r.flush(pagina([saiu])));
      expect(linha()).toContain('Em viagem');
      expect(linha()).not.toContain('Saída atrasada');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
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

  it('a agenda mostra as viagens no calendário e os carros do dia escolhido, sem as canceladas', () => {
    preparar();
    const fixture = TestBed.createComponent(AgendaTransporteComponent);
    const tela = fixture.componentInstance;
    const desenhar = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    };
    const linhas = () => [...fixture.nativeElement.querySelectorAll('table:not(.calendario) tbody tr')].map((l) => l.textContent);
    const doPeriodo = (numero: string) =>
      http.expectOne((r) => r.url === '/api/viagens' && !r.params.has('emAberto') && r.params.get('page') === numero);
    tela.dia = '2020-01-10';
    fixture.detectChanges();
    // Enquanto carrega, nenhum carro parece livre
    expect(fixture.nativeElement.textContent).not.toContain('Livre o dia todo');
    http.expectOne((r) => r.url === '/api/veiculos/resumos').flush(pagina([CARRO, VAN]));
    const primeira = doPeriodo('0');
    expect([primeira.request.params.get('inicio'), primeira.request.params.get('fim')]).toEqual(['2019-12-29', '2020-02-01']);
    primeira.flush({ content: [VIAGEM, { ...VIAGEM, id: 8, veiculo: CARRO, status: 'CANCELADA' }], page: { totalPages: 2 } });
    // Mês com mais de uma página: busca as que faltam. Esta viagem dura dois dias
    doPeriodo('1').flush(pagina([{ ...VIAGEM, id: 9, veiculo: CARRO, destino: 'Curitiba',
      saidaPrevista: '2020-01-20T07:00:00', retornoPrevisto: '2020-01-21T18:00:00' }]));
    desenhar();
    const eventos = [...fixture.nativeElement.querySelectorAll('.evento')].map((e) => e.textContent);
    expect(eventos).toEqual(['07:00 Van: Londrina', '07:00 Cronos: Curitiba']);
    expect(linhas()[0]).toContain('Livre o dia todo');
    expect(linhas()[1]).toContain('07:00 às 12:00');
    expect(linhas()[1]).toContain('Aguardando saída');
    // Ocupado de manhã, o carro ainda pode sair à tarde
    const agendar = [...fixture.nativeElement.querySelectorAll('tbody button[aria-label^="Agendar viagem com"]')];
    expect(agendar.length).toBe(2);

    // Outro dia do mesmo mês não consulta a API de novo
    const dia21 = fixture.nativeElement.querySelector('[aria-label^="21 de"][aria-label$="viagens: 0"]') as HTMLButtonElement;
    dia21.click();
    desenhar();
    expect(dia21.isConnected).toBe(true);
    expect(dia21.getAttribute('aria-pressed')).toBe('true');
    expect(tela.dia).toBe('2020-01-21');
    // A que saiu no dia 20 fica só no dia 20, mas o carro não aparece livre
    expect(linhas()[0]).not.toContain('Curitiba');
    expect(linhas()[0]).not.toContain('Livre o dia todo');
    expect(tela.totalViagens()).toBe(0);
    const ver = [...fixture.nativeElement.querySelectorAll('tbody .btn-link')].find((b) => b.textContent === 'ver viagem de 20/01');
    ver.click();
    http.expectOne('/api/veiculos/resumos/2').flush(CARRO);
    desenhar();
    expect(tela.dia).toBe('2020-01-20');
    expect(linhas()[0]).toContain('07:00 (volta 21/01 às 18:00)');
    expect(linhas()[0]).toContain('Curitiba');
    tela.veiculoId = 1;
    tela.filtrarVeiculo();
    http.expectOne('/api/veiculos/resumos/1').flush(CARRO);
    desenhar();
    expect(linhas().length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.evento').length).toBe(1);

    (fixture.nativeElement.querySelector('[aria-label="Mês anterior"]') as HTMLButtonElement).click();
    expect(tela.dia).toBe('2019-12-01');
    http.expectOne('/api/veiculos/resumos/1').flush(CARRO);
    doPeriodo('0').flush(pagina([]));
  });

  it('o calendário completa as semanas, inclusive em fevereiro', () => {
    expect(semanasDoMes('2026-02-10').length).toBe(4);
    const agosto = semanasDoMes('2026-08-31');
    expect(agosto.length).toBe(6);
    expect([agosto[0][0], agosto[5][6]]).toEqual(['2026-07-26', '2026-09-05']);
  });

  it('os cadastros validam placa, CPF e CNH', () => {
    preparar();
    const veiculo = TestBed.createComponent(VeiculoComponent);
    veiculo.detectChanges();
    http.expectOne((r) => r.url === '/api/veiculos').flush(pagina([CARRO]));
    veiculo.componentInstance.novo = { placa: 'abc-12', modelo: 'Van', tipo: 'VAN', capacidade: 15 };
    expect(veiculo.componentInstance.formValido()).toBe(false);
    veiculo.componentInstance.novo.placa = 'abc-1234';
    expect(veiculo.componentInstance.formValido()).toBe(true);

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
