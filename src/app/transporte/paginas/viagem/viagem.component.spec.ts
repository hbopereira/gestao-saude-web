import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { semanasDoMes } from '../../../templates/calendario/calendario.component';
import { AgendaTransporteComponent } from '../agenda-transporte/agenda-transporte.component';
import { MotoristaComponent } from '../motorista/motorista.component';
import { VeiculoComponent } from '../veiculo/veiculo.component';
import { ViagemComponent } from './viagem.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const VAN = { id: 1, placa: 'ABC1D23', modelo: 'Van', tipo: 'VAN', capacidade: 15, ativo: true };
const CARRO = { id: 2, placa: 'ABC1234', modelo: 'Cronos', tipo: 'CARRO', capacidade: 4, ativo: true };
const VIAGEM = {
  id: 7, veiculo: VAN, motorista: { id: 3, nome: 'João', telefone: null }, destino: 'Londrina', passageiros: 10,
  saidaPrevista: '2020-01-10T07:00:00', retornoPrevisto: '2020-01-10T12:00:00', observacao: null, status: 'AGENDADA',
  saidaEm: null, kmSaida: null, retornoEm: null, kmRetorno: null, motivoCancelamento: null, usuario: { id: 1, nome: 'Ana' },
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
    // Nomes da agenda, conferidos no teste dela
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    http.verify();
  });

  it('deve agendar com o veículo e o dia vindos da agenda, respeitando a lotação', () => {
    preparar({ veiculo: '2', dia: '2090-01-10' });
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/viagens' && r.params.get('emAberto') === 'true').flush(pagina([]));
    http.expectOne('/api/veiculos/2').flush(CARRO);
    const tela = fixture.componentInstance;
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
    requisicao.flush(VIAGEM);
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([]));
  });

  it('aberta pelo Visualizar da agenda, avisa quando o veículo volta', () => {
    preparar({ veiculo: '1', dia: '2090-01-10', visualizar: 'true' });
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    http.expectOne('/api/veiculos/1').flush(VAN);
    const lista = http.expectOne((r) => r.url === '/api/viagens');
    expect(['veiculoId', 'inicio', 'fim', 'emAberto'].map((p) => lista.request.params.get(p)))
      .toEqual(['1', '2090-01-10', '2090-01-10', 'true']);
    const as = (id: number, saida: string, retorno: string) =>
      ({ ...VIAGEM, id, saidaPrevista: `2090-01-10T${saida}:00`, retornoPrevisto: `2090-01-10T${retorno}:00` });
    // A API devolve fora de ordem
    lista.flush(pagina([as(8, '14:00', '17:30'), as(7, '07:00', '09:00')]));
    const aviso = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.alert-warning')?.textContent.replace(/\s+/g, ' ');
    };
    expect(aviso()).toContain('Van ABC1D23 ocupado: 2 viagens neste dia. Livre só depois do retorno previsto, 17:30, ou nos intervalos.');
    expect(aviso()).not.toContain('atrasada');
    expect(aviso()).not.toContain('07:00');
    fixture.nativeElement.querySelector('.alert-warning button').click();
    aviso();
    const horarios = [...fixture.nativeElement.querySelectorAll('.alert-warning li')].map((l) => l.textContent.trim().replace(/\s+/g, ' '));
    expect(horarios).toEqual(['07:00 às 09:00 Londrina', '09:00 às 14:00 Livre', '14:00 às 17:30 Londrina']);
    expect(fixture.componentInstance.nova.veiculoId).toBe(1);

    // Com a viagem cancelada, o veículo ficou livre
    fixture.componentInstance.carregar();
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([]));
    expect(aviso()).toBeUndefined();
  });

  it('aberta pelo Registrar da agenda, avisa sobre todos os veículos ocupados do dia', () => {
    preparar({ dia: '2090-01-10', registrar: 'true' });
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    const lista = http.expectOne((r) => r.url === '/api/viagens');
    expect(['veiculoId', 'inicio', 'fim', 'emAberto'].map((p) => lista.request.params.get(p)))
      .toEqual([null, '2090-01-10', '2090-01-10', 'true']);
    const viagem = (id: number, saida: string, extra = {}) => ({ ...VIAGEM, id, veiculo: { ...VAN, id, modelo: 'Carro ' + id },
      saidaPrevista: `2090-01-10T${saida}:00`, retornoPrevisto: '2090-01-10T18:00:00', ...extra });
    // A lista tem outra página: o aviso busca o dia inteiro
    lista.flush({ content: [viagem(1, '09:00')], page: { size: 20, number: 0, totalElements: 21, totalPages: 2 } });
    http.expectOne((r) => r.url === '/api/viagens' && r.params.get('size') === '100').flush(pagina([
      viagem(1, '09:00'), viagem(2, '08:00'), viagem(3, '07:00'), viagem(5, '06:00', { status: 'CONCLUIDA' }),
      viagem(4, '10:00', { status: 'EM_ANDAMENTO', saidaPrevista: '2020-01-09T10:00:00', retornoPrevisto: '2020-01-09T18:00:00' })]));
    const linhas = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      return [...fixture.nativeElement.querySelectorAll('.alert-warning > div')].map((d) => d.textContent.trim().replace(/\s+/g, ' '));
    };
    // O atrasado vem primeiro, e só três aparecem até pedir todos
    expect(linhas().map((l) => l.substring(0, 7))).toEqual(['Carro 4', 'Carro 3', 'Carro 2']);
    expect(linhas()[0]).toContain('Chegada atrasada');
    expect(linhas()[1]).toContain('Livre só depois do retorno previsto, 18:00');
    const botoes = fixture.nativeElement.querySelectorAll('.alert-warning button');
    expect(botoes[3].textContent).toBe('Ver todos os 4 veículos ocupados');
    botoes[3].click();
    expect(linhas().length).toBe(4);
    // Não escolhe veículo nem data para uma viagem nova
    expect(fixture.componentInstance.nova.veiculoId).toBeNull();
    expect(fixture.componentInstance.nova.saidaPrevista).toBe('');
  });

  it('passado o horário sem registrar a saída, a viagem fica atrasada sozinha', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-05-10T06:59:40'));
      preparar();
      const fixture = TestBed.createComponent(AgendaTransporteComponent);
      fixture.detectChanges();
      http.expectOne((r) => r.url === '/api/veiculos').flush(pagina([VAN]));
      http.expectOne((r) => r.url === '/api/viagens').flush(pagina([{ ...VIAGEM, saidaPrevista: '2026-05-10T07:00:00', retornoPrevisto: '2026-05-10T12:00:00' }]));
      const linha = () => {
        fixture.changeDetectorRef.markForCheck();
        fixture.detectChanges();
        return fixture.nativeElement.querySelector('table:not(.calendario) tbody tr').textContent;
      };
      expect(linha()).toContain('Agendada');
      expect(linha()).toContain('Livre após 12:00');
      // Sem recarregar nem consultar a API de novo
      vi.advanceTimersByTime(90_000);
      expect(linha()).toContain('Saída atrasada');
      expect(linha()).toContain('Aguardando saída');
      expect(linha()).not.toContain('Agendada');
      expect(fixture.nativeElement.querySelector('.evento').className).toContain('text-bg-danger');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a lista de pessoas define o total, com os acompanhantes, e vira a folha do motorista', () => {
    preparar();
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([VIAGEM]));
    const tela = fixture.componentInstance;
    const maria = { nome: 'Maria', localPartida: 'Residência', destino: 'Hospital Bom Jesus', acompanhante: true };

    tela.editar({ ...VIAGEM, veiculo: CARRO });
    // O formulário espera os nomes, para não salvar sem eles
    expect(tela.editandoId).toBeNull();
    http.expectOne('/api/viagens/7/pessoas').flush([maria]);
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
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([VIAGEM]));

    tela.abrirLista(VIAGEM);
    http.expectOne('/api/viagens/7/pessoas').flush([]);
    expect(tela.folha).toBeNull();
    expect(tela.erro).toContain('ainda não tem os nomes');
    tela.abrirLista(VIAGEM);
    http.expectOne('/api/viagens/7/pessoas').flush([maria, { ...maria, nome: 'José', acompanhante: false }]);
    expect(tela.folha!.linhas[0]).toEqual([1, 'Maria', 'Residência', 'Hospital Bom Jesus', 'Sim', 2]);
    expect(tela.folha!.totais![5]).toBe(3);
    expect(tela.folha!.filtros).toContain('Saída: 10/01/2020 07:00 | Retorno previsto: 10/01/2020 12:00');
  });

  it('só libera a saída a partir do dia marcado', () => {
    preparar();
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    const dia = (dias: number) => {
      const d = new Date();
      d.setDate(d.getDate() + dias);
      return d.toLocaleDateString('sv-SE');
    };
    const viagens = [dia(1), dia(0), dia(-1)].map((d, i) => ({ ...VIAGEM, id: i + 1, saidaPrevista: `${d}T23:59:00` }));
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina(viagens));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const botoes = [...fixture.nativeElement.querySelectorAll('tbody .btn-success')] as HTMLButtonElement[];
    expect(botoes.map((b) => b.disabled)).toEqual([true, false, false]);
    expect(fixture.nativeElement.textContent.match(/Saída liberada em/g).length).toBe(1);

    // Na janela, a data também não pode voltar para antes do dia marcado
    const tela = fixture.componentInstance;
    tela.abrirRegistro(viagens[1], 'saida');
    expect(tela.registroValido()).toBe(true);
    tela.registrando!.quando = `${dia(-1)}T10:00`;
    expect(tela.registroValido()).toBe(false);
  });

  it('deve registrar a saída e mostrar o atraso', () => {
    preparar();
    const fixture = TestBed.createComponent(ViagemComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([VIAGEM]));
    const tela = fixture.componentInstance;
    tela.abrirRegistro(VIAGEM, 'saida');
    Object.assign(tela.registrando!, { quando: '2020-01-10T07:10', km: 1000 });
    tela.confirmarRegistro();
    const requisicao = http.expectOne('/api/viagens/7/saida');
    expect(requisicao.request.body).toEqual({ quando: '2020-01-10T07:10', km: 1000 });
    requisicao.flush(VIAGEM);
    http.expectOne((r) => r.url === '/api/viagens').flush(pagina([{ ...VIAGEM, status: 'EM_ANDAMENTO' }]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chegada atrasada');
    expect(tela.registrando).toBeNull();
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
      http.expectOne((r) => r.url === '/api/viagens' && r.params.get('page') === numero);
    tela.dia = '2020-01-10';
    fixture.detectChanges();
    // Enquanto carrega, nenhum carro parece livre
    expect(fixture.nativeElement.textContent).not.toContain('Livre o dia todo');
    http.expectOne((r) => r.url === '/api/veiculos').flush(pagina([CARRO, VAN]));
    const primeira = doPeriodo('0');
    expect([primeira.request.params.get('inicio'), primeira.request.params.get('fim')]).toEqual(['2019-12-29', '2020-02-01']);
    primeira.flush({ content: [VIAGEM, { ...VIAGEM, id: 8, veiculo: CARRO, status: 'CANCELADA' }], page: { totalPages: 2 } });
    // Mês com mais de uma página: busca as que faltam. Esta viagem dura dois dias
    doPeriodo('1').flush(pagina([{ ...VIAGEM, id: 9, veiculo: CARRO, destino: 'Curitiba',
      saidaPrevista: '2020-01-20T07:00:00', retornoPrevisto: '2020-01-21T18:00:00' }]));
    desenhar();
    const eventos = [...fixture.nativeElement.querySelectorAll('.evento')].map((e) => e.textContent);
    expect(eventos).toEqual(['07:00 Van: Londrina', '07:00 Cronos: Curitiba', '07:00 Cronos: Curitiba']);
    expect(linhas()[0]).toContain('Livre o dia todo');
    expect(linhas()[1]).toContain('07:00 às 12:00');
    expect(linhas()[1]).toContain('Aguardando saída');
    const botoes = () => [...fixture.nativeElement.querySelectorAll('tbody a.btn')].map((b) => [b.textContent, b.getAttribute('href')]);
    expect(botoes()).toEqual([['Agendar', '/transporte/viagens?veiculo=2&dia=2020-01-10'],
      ['Visualizar', '/transporte/viagens?veiculo=1&dia=2020-01-10&visualizar=true']]);

    // Outro dia do mesmo mês não consulta a API de novo
    const dia21 = fixture.nativeElement.querySelector('[aria-label^="21 de"][aria-label$="viagens: 1"]') as HTMLButtonElement;
    dia21.click();
    desenhar();
    expect(dia21.isConnected).toBe(true);
    expect(dia21.getAttribute('aria-pressed')).toBe('true');
    expect(tela.dia).toBe('2020-01-21');
    expect(linhas()[0]).toContain('Curitiba');
    tela.veiculoId = 1;
    tela.filtrarVeiculo();
    http.expectOne('/api/veiculos/1').flush(CARRO);
    desenhar();
    expect(linhas().length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.evento').length).toBe(1);

    (fixture.nativeElement.querySelector('[aria-label="Mês anterior"]') as HTMLButtonElement).click();
    expect(tela.dia).toBe('2019-12-01');
    http.expectOne('/api/veiculos/1').flush(CARRO);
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
