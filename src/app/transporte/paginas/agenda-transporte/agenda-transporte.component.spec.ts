import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { AgendaTransporteComponent } from './agenda-transporte.component';
import { AdicionarPessoaComponent } from './components/adicionar-pessoa/adicionar-pessoa.component';
import { AgendarViagemComponent } from './components/agendar-viagem/agendar-viagem.component';
import { CancelarViagemComponent } from './components/cancelar-viagem/cancelar-viagem.component';

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('AgendaTransporteComponent', () => {
  let component: AgendaTransporteComponent;
  let http: HttpTestingController;
  let fixture: ComponentFixture<AgendaTransporteComponent>;
  const tela = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const carro = (id: number, ativo = true) => ({ id, modelo: 'Carro ' + id, placa: 'TST000' + id, tipo: 'CARRO', capacidade: 4, ativo });
  const pagina = (content: object[], totalPages = 1) =>
    ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });
  const viagem = (id: number, veiculo: object) => ({
    id, veiculo, motorista: { id: 1, nome: 'M', telefone: null }, destino: 'D' + id, passageiros: 1, observacao: null, status: 'AGENDADA',
    saidaPrevista: component.dia + 'T08:00:00', retornoPrevisto: component.dia + 'T09:00:00',
  });
  const veiculos = () => http.expectOne((r) => r.url === '/api/veiculos/resumos');
  const viagens = () => http.expectOne((r) => r.url === '/api/viagens' && !r.params.has('emAberto'));
  const abertas = () => http.expectOne((r) => r.url === '/api/viagens' && r.params.get('emAberto') === 'true');
  const botao = (texto: string) => [...tela().querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgendaTransporteComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AgendaTransporteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // O carro 2 está em outra página e o 9 foi inativado
    viagens().flush(pagina([viagem(1, carro(1)), viagem(2, carro(2)), viagem(3, carro(9, false))]));
    expect(component.carregando).toBe(true);
    veiculos().flush(pagina([carro(1)], 2));
  });

  afterEach(() => {
    http.match((r) => ['/api/pedidos-ambulancia', '/api/avisos-viagem'].includes(r.url)).filter((r) => !r.cancelled).forEach((r) => r.flush({ content: [], page: { size: 5, number: 0, totalElements: 0, totalPages: 0 } }));
    http.match((r) => r.url === '/api/viagens' && r.params.has('emAberto')).filter((r) => !r.cancelled).forEach((r) => r.flush(pagina([])));
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    http.verify();
  });

  it('mostra o motorista e os passageiros, buscando só os nomes das viagens da página', () => {
    expect(tela().textContent).toContain('Passageiros (1 de 4 lugares): carregando...');
    const nomes = http.expectOne((r) => r.url === '/api/viagens/pessoas');
    expect(nomes.request.params.get('ids')).toBe('1,3');
    nomes.flush([{ viagemId: 1, nome: 'Maria', acompanhante: false }]);
    const linhas = [...tela().querySelectorAll('table:not(.calendario) tbody tr')].map((l) => l.textContent);
    expect(linhas[0]).toContain('Motorista: M');
    expect(linhas[0]).toContain('Passageiros (1 de 4 lugares): Maria');
    expect(linhas[1]).toContain('nomes não informados');
    // Os nomes já buscados não são pedidos de novo
    component.montar();
    http.expectNone((r) => r.url === '/api/viagens/pessoas');
  });

  it('adiciona pessoa pela janela, sem sair da agenda', () => {
    http.expectOne((r) => r.url === '/api/viagens/pessoas').flush([{ viagemId: 1, nome: 'Maria', acompanhante: false }]);
    botao('Pessoa').click();
    tela();
    const janela = fixture.debugElement.query(By.directive(AdicionarPessoaComponent)).componentInstance as AdicionarPessoaComponent;
    expect(janela.valido()).toBe(false);
    const maria = { nome: 'Maria', localPartida: 'Residência', destino: 'Hospital Bom Jesus', acompanhante: false };
    http.expectOne('/api/viagens/1/pessoas').flush([maria]);
    expect(janela.nova.destino).toBe('Hospital Bom Jesus');
    Object.assign(janela.nova, { nome: ' José ', localPartida: 'Hospital', acompanhante: true });
    janela.adicionar();
    const envio = http.expectOne({ method: 'POST', url: '/api/viagens/1/pessoas' });
    expect(envio.request.body).toEqual({ nome: 'José', localPartida: 'Hospital', destino: 'Hospital Bom Jesus', acompanhante: true });
    envio.flush({ ...viagem(1, carro(1)), passageiros: 3 });
    expect(tela().textContent).toContain('Passageiros (3 de 4 lugares): Maria, José (com acompanhante)');
    // A janela continua aberta para a próxima, que só cabe sem acompanhante
    expect(janela.nova.nome).toBe('');
    Object.assign(janela.nova, { nome: 'Ana', localPartida: 'Hospital', acompanhante: true });
    expect(janela.valido()).toBe(false);
    janela.nova.acompanhante = false;
    expect(janela.valido()).toBe(true);
    botao('Fechar').click();
    expect(tela().querySelector('.modal')).toBeNull();
  });

  it('busca os carros por página sem buscar as viagens de novo', () => {
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([1, 9]);
    component.irParaPagina(1);
    const segunda = veiculos();
    expect(segunda.request.params.get('page')).toBe('1');
    expect(segunda.request.params.get('size')).toBe('10');
    // A página atual continua na tela até a próxima chegar
    expect(tela().textContent).toContain('Carro 1');
    segunda.flush(pagina([carro(2)], 2));
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([2]);
    expect(component.linhas[0].viagens.length).toBe(1);
  });

  it('imprime as viagens do dia de todas as páginas', () => {
    window.scrollTo = () => {};
    component.imprimirAgenda();
    expect(component.folha?.linhas.length).toBe(3);
  });

  it('com um veículo no filtro mostra só ele', () => {
    component.veiculoId = 2;
    component.filtrarVeiculo();
    http.expectOne('/api/veiculos/resumos/2').flush(carro(2));
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([2]);
    expect(component.eventos.length).toBe(1);
  });

  it('avisa sobre as atrasadas de outros dias e registra a chegada sem sair da agenda', () => {
    const consulta = abertas();
    expect(consulta.request.params.has('inicio')).toBe(false);
    const antiga = (id: number, extra = {}) => ({ ...viagem(id, carro(id)), saidaPrevista: '2020-01-10T08:00:00', retornoPrevisto: '2020-01-10T09:00:00', kmSaida: 10, ...extra });
    // A que ainda está no prazo não entra
    consulta.flush(pagina([antiga(20, { status: 'EM_ANDAMENTO' }), antiga(21), antiga(22, { status: 'EM_ANDAMENTO', retornoPrevisto: '2090-01-10T09:00:00' })]));
    const linhas = () => [...tela().querySelectorAll('.alert-warning > div')].map((l) => l.textContent!.trim().replace(/\s+/g, ' '));
    expect(linhas().length).toBe(1);
    expect(linhas()[0]).toContain('Chegada atrasada: Carro 20 TST00020, D20, 10/01 09:00');
    botao('Ver todas as 2 viagens atrasadas').click();
    expect(linhas()[1]).toContain('Saída atrasada');

    botao('Registrar chegada').click();
    expect(tela().querySelector('.modal-title')!.textContent).toBe('Registrar chegada');
    botao('Registrar').click();
    const envio = http.expectOne('/api/viagens/20/chegada');
    // O km é do motorista
    expect(Object.keys(envio.request.body)).toEqual(['quando']);
    envio.flush(antiga(20, { status: 'CONCLUIDA' }));
    expect(tela().querySelector('.modal')).toBeNull();
    expect(linhas()).toHaveLength(1);
    expect(toast()).toContain('Chegada de D20 registrada.');
  });

  it('o menu Mais altera, imprime a lista e cancela a viagem', () => {
    window.scrollTo = () => {};
    botao('Mais').click();
    botao('Lista do motorista').click();
    http.expectOne('/api/viagens/1/pessoas').flush([]);
    expect(component.folha).toBeNull();
    expect(toast()).toContain('ainda não tem os nomes');
    // O menu fecha depois da escolha
    expect(botao('Alterar viagem')).toBeUndefined();
    component.abrirLista(component.linhas[0].viagens[0]);
    http.expectOne('/api/viagens/1/pessoas').flush([{ nome: 'Maria', localPartida: 'Residência', destino: 'Hospital', acompanhante: true }]);
    expect(component.folha!.linhas[0]).toEqual([1, 'Maria', 'Residência', 'Hospital', 'Sim', 2]);
    component.folha = null;

    botao('Mais').click();
    botao('Cancelar viagem').click();
    tela();
    (fixture.debugElement.query(By.directive(CancelarViagemComponent)).componentInstance as CancelarViagemComponent).confirmar('Chuva');
    const envio = http.expectOne('/api/viagens/1/cancelamento');
    expect(envio.request.body).toEqual({ motivo: 'Chuva' });
    envio.flush({ ...viagem(1, carro(1)), status: 'CANCELADA' });
    expect(tela().querySelector('.modal')).toBeNull();
    expect(component.linhas[0].viagens.length).toBe(0);
    expect(tela().textContent).toContain('Livre o dia todo');
  });

  it('a viagem agendada aparece no dia dela sem recarregar o mês', () => {
    botao('Agendar viagem').click();
    expect(tela().querySelector('.modal-title')!.textContent).toContain('Agendar viagem');
    component.viagemSalva({ ...viagem(30, carro(1)), saidaPrevista: component.dia + 'T10:00:00', retornoPrevisto: component.dia + 'T11:00:00' } as never);
    expect(tela().querySelector('.modal')).toBeNull();
    expect(component.linhas[0].viagens.map((v) => v.id)).toEqual([1, 30]);
    expect(toast()).toContain('Viagem para D30 agendada.');
  });

  it('com volta em outro dia, a viagem passa para o dia da volta quando a saída é registrada', () => {
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    const hoje = component.dia;
    const d = new Date(hoje + 'T12:00');
    d.setDate(d.getDate() + 1);
    const amanha = d.toLocaleDateString('sv-SE');
    const longa = { ...viagem(40, carro(1)), saidaPrevista: hoje + 'T00:00:00', retornoPrevisto: amanha + 'T13:08:00', saidaEm: null };
    const ids = () => component.linhas[0].viagens.map((v) => v.id);
    component.viagemSalva(longa as never);
    expect(ids()).toContain(40);

    component.viagemRegistrada({ ...longa, status: 'EM_ANDAMENTO', saidaEm: hoje + 'T00:05:00' } as never);
    expect(ids()).not.toContain(40);
    const [, mes, dia] = amanha.split('-');
    expect(toast()).toContain(`A viagem agora aparece no dia da volta, ${dia}/${mes}.`);
    // No dia da saída, o carro continua ocupado
    expect(component.linhas[0].deOutroDia?.id).toBe(40);
    expect(component.eventos.find((e) => e.id === 40)).toMatchObject({ inicio: amanha, fim: amanha, texto: 'Volta 13:08 Carro 1: D40' });

    component.dia = amanha;
    component.montar();
    expect(ids()).toEqual([40]);
    expect(tela().textContent!.replace(/\s+/g, ' ')).toContain(`Volta às 13:08 (saiu ${hoje.substring(8)}/${hoje.substring(5, 7)} às 00:05)`);
    // Registrada a chegada, fica no mesmo dia
    component.viagemRegistrada({ ...longa, status: 'CONCLUIDA' } as never);
    expect(ids()).toEqual([40]);
  });

  it('atende o pedido do hospital já com o paciente e o destino', () => {
    const pedido = {
      id: 5, pacienteId: 9, pacienteNome: 'Maria da Silva', destino: 'HU Londrina', urgente: true, previstaPara: null, maca: true,
      oxigenio: true, enfermagem: false, acompanhante: true, solicitadoEm: component.dia + 'T00:00:00', viagemId: null, canceladoEm: null,
    };
    http.expectOne((r) => r.url === '/api/pedidos-ambulancia').flush(pagina([pedido, { ...pedido, id: 6, viagemId: 2, canceladoEm: 'x' }]));
    expect(tela().textContent).toContain('2 pedidos do hospital para resolver');
    expect(tela().textContent).toContain('Vai de maca, oxigênio');
    [...tela().querySelectorAll('app-pedidos-hospital button')].map((b) => b as HTMLButtonElement)[0].click();
    tela();
    const janela = fixture.debugElement.query(By.directive(AgendarViagemComponent)).componentInstance as AgendarViagemComponent;
    expect(janela.nova.pessoas).toEqual([
      { nome: 'Maria da Silva', localPartida: 'Hospital', destino: 'HU Londrina', acompanhante: true, pacienteId: 9 }]);
    // De maca, só em ambulância
    Object.assign(janela.nova, { motoristaId: 1, retornoPrevisto: '2099-01-01T10:00' });
    janela['escolherVeiculo'](carro(1));
    expect(janela.faltaMaca()).toBe(true);
    expect(janela.formValido()).toBe(false);
    janela['escolherVeiculo']({ ...carro(4), tipo: 'AMBULANCIA' });
    expect(janela.formValido()).toBe(true);
    janela.salvar();
    const envio = http.expectOne({ method: 'POST', url: '/api/viagens' });
    expect(envio.request.body).toMatchObject({ pedidoId: 5, passageiros: 2, destino: 'HU Londrina' });
    envio.flush(viagem(50, carro(4)));
    // O aviso é conferido de novo
    expect(http.match((r) => r.url === '/api/pedidos-ambulancia').length).toBe(1);
  });

  it('escolher um nome do cadastro liga o passageiro ao paciente, e digitar de novo desliga', () => {
    vi.useFakeTimers();
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    botao('Pessoa').click();
    tela();
    http.expectOne('/api/viagens/1/pessoas').flush([]);
    const janela = fixture.debugElement.query(By.directive(AdicionarPessoaComponent)).componentInstance as AdicionarPessoaComponent;
    const nome = tela().querySelector<HTMLInputElement>('#nomePessoa')!;
    const digitar = (texto: string) => {
      nome.value = texto;
      nome.dispatchEvent(new Event('input'));
      vi.advanceTimersByTime(300);
    };
    digitar('Ma');
    http.expectNone((r) => r.url === '/api/viagens/pacientes');
    digitar('Mari');
    http.expectOne((r) => r.url === '/api/viagens/pacientes').flush(pagina([{ id: 9, nome: 'Maria da Silva', dataNascimento: '1980-01-01' }]));
    tela().querySelector('app-nome-passageiro .dropdown-item')!.dispatchEvent(new Event('mousedown'));
    expect(janela.nova).toMatchObject({ nome: 'Maria da Silva', pacienteId: 9 });
    digitar('Mariana');
    expect(janela.nova.pacienteId).toBeUndefined();
    http.match((r) => r.url === '/api/viagens/pacientes').forEach((r) => r.flush(pagina([])));
    vi.useRealTimers();
  });
});

describe('AgendaTransporteComponent: calendário e carros do dia', () => {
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
});
