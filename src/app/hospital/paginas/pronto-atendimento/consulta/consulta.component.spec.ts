import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { hoje } from '../../../../util/validacoes';
import { ItemSaida } from '../../../model/alta';
import { ItemFila } from '../../../model/atendimento';
import { Exame } from '../../../model/exame';
import { Medicacao } from '../../../model/medicacao';
import { AltaComponent } from '../../../templates/alta/alta.component';
import { FichaConsultaComponent } from '../components/ficha-consulta/ficha-consulta.component';
import { ConsultaComponent } from './consulta.component';

describe('ConsultaComponent: exames, documentos e óbito', () => {
  const pagina = (content: object[], totalPages = 1) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });
  const EXAME: Exame = {
    id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', setor: 'Enfermaria', leito: 'Leito 2', nome: 'Hemograma', motivo: 'Febre',
    urgente: true, status: 'PEDIDO', pedidoEm: '2026-12-24T08:00:00', pedidoPor: 'Dra. Ana', fazerAte: null, ondeFazer: null, feitoEm: null, prontoEm: null, resultado: null,
    resultadoPorId: null, resultadoPor: null, motivoEncerrado: null, anexos: 0,
  };
  const SAIDA: ItemSaida = {
    id: 1, senha: 'A001', pacienteNome: 'Maria da Silva', conduta: 'OBITO', destino: null, chegadaEm: '2026-12-24T08:00:00',
    encerradoEm: '2026-12-24T10:00:00', comReceita: false, digitadoPor: null, internacaoId: 5, semDeclaracaoObito: true, comPedidoExame: false, chegouEm: null,
  };
  const FICHA = {
    id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-24T08:00:00', queixa: 'Dor', risco: 'VERDE',
    paciente: { nome: 'Maria da Silva', dataNascimento: '1959-01-01', alergias: null },
    pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
    avaliacao: 'Grave', diagnostico: 'Infarto', cid: 'I21', orientacoes: null, conduta: null, transferenciaDestino: null, pedidoAmbulanciaId: null,
  };
  const PAPEL = {
    tipo: 'ATESTADO', paciente: 'Maria da Silva', cpf: null, nascimento: '1959-01-01', emitidoEm: '2026-12-24T10:00:00', emissor: 'Dra. Ana',
    registroEmissor: null, dias: 2, inicio: '2026-12-24', cid: null, entrada: null, saida: null, especialidade: null, motivo: null, observacao: null,
  };

  let http: HttpTestingController;
  let perfis: string[];
  let imprimir: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    perfis = ['MEDICO'];
    localStorage.clear();
    imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    imprimir.mockClear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const desenhar = (fixture: { changeDetectorRef: { markForCheck(): void }; detectChanges(): void }) => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const responder = (url: string, corpo: object | null) => http.match((r) => r.url === url).filter((r) => !r.cancelled).forEach((r) => r.flush(corpo));

  it('na alta o médico salva o exame do cancelamento e imprime o pedido', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(FICHA);
    desenhar(fixture);
    responder('/api/pronto-atendimento/1/historico', pagina([]));
    http.expectOne((r) => r.params.has('anterioresA')).flush(pagina([]));
    responder('/api/exames', pagina([EXAME]));
    responder('/api/documentos', pagina([]));
    const c = fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
    const tela: HTMLElement = fixture.nativeElement;
    c.consulta.conduta = 'ALTA';
    desenhar(fixture);
    expect(c.papeisDaAlta()).toBe('');
    tela.querySelector<HTMLButtonElement>('[aria-label="Fazer Hemograma depois da alta"]')!.click();
    http.expectOne('/api/exames/7/depois-da-alta').flush(null);
    responder('/api/exames', pagina([{ ...EXAME, fazerAte: '2027-02-24' }]));
    desenhar(fixture);
    expect(tela.textContent).not.toContain('será cancelado');
    expect(tela.textContent).toContain('Dar alta e imprimir pedido de exame');

    c.consulta.alta.volta = 'NAO';
    c.concluir(true);
    http.expectOne((r) => r.method === 'PUT').flush(null);
    desenhar(fixture);
    http.expectOne('/api/exames/pedido-impresso/1').flush({
      paciente: 'Maria da Silva', cpf: null, cns: null, nascimento: '1959-01-01',
      folhas: [{ medico: 'Dra. Ana', registroMedico: 'CRM 1', pedidoEm: '2026-12-24T08:00:00',
        exames: [{ nome: 'Hemograma', motivo: null, urgente: false, fazerAte: '2027-02-24', ondeFazer: 'Ivaiporã' }] }],
    });
    responder('/api/prazos-risco', []);
    responder('/api/pronto-atendimento', pagina([]));
    responder('/api/pronto-atendimento/resumo', null);
    desenhar(fixture);
    TestBed.tick();
    expect(tela.querySelector('app-folha-pedido-exame')!.textContent).toContain('Fazer em Ivaiporã, até 24/02/2027');
    expect(imprimir).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('na consulta: imprimir um documento não perde o texto, e o óbito exige a hora', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(FICHA);
    desenhar(fixture);
    responder('/api/pronto-atendimento/1/historico', pagina([]));
    responder('/api/exames', pagina([EXAME]));
    responder('/api/documentos', pagina([]));
    const c = fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
    const tela: HTMLElement = fixture.nativeElement;
    c.consulta.avaliacao = 'Texto digitado';

    fixture.componentInstance.documento = 4;
    desenhar(fixture);
    http.expectOne('/api/documentos/4').flush(PAPEL);
    desenhar(fixture);
    TestBed.tick();
    expect(imprimir).toHaveBeenCalled();
    expect(tela.textContent).toContain('2 dias');
    expect(tela.textContent).not.toContain('informado com a autorização');
    fixture.componentInstance.documento = null;
    desenhar(fixture);
    expect(c.consulta.avaliacao).toBe('Texto digitado');

    c.consulta.conduta = 'ALTA';
    desenhar(fixture);
    expect(tela.textContent).toContain('Ainda não foi feito e será cancelado');
    c.consulta.conduta = 'OBITO';
    desenhar(fixture);
    expect(tela.querySelector('app-obito')!.textContent).toContain('Maria da Silva');
    expect(c.rotuloConcluir()).toBe('Registrar óbito');
    expect(c.valido()).toBe(false);
    c.consulta.obito.em = '2026-12-24T09:30';
    expect(c.valido()).toBe(true);
    c.concluir();
    const envio = http.expectOne((r) => r.method === 'PUT');
    expect(envio.request.body).toMatchObject({ conduta: 'OBITO', obitoEm: '2026-12-24T09:30', declaracaoObito: null });
    expect(envio.request.body.obito).toBeUndefined();
    envio.flush(null);
    fixture.destroy();
  });

  it('das saídas o médico informa a declaração e abre a internação', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(null);
    desenhar(fixture);
    responder('/api/prazos-risco', []);
    responder('/api/pronto-atendimento', pagina([]));
    responder('/api/pronto-atendimento/resumo', null);
    const tela: HTMLElement = fixture.nativeElement;
    http.expectNone('/api/pronto-atendimento/saidas');
    [...tela.querySelectorAll<HTMLButtonElement>('.nav-link')].find((b) => b.textContent!.includes('Saídas'))!.click();
    desenhar(fixture);
    responder('/api/pronto-atendimento/saidas', pagina([SAIDA]));
    desenhar(fixture);
    expect(tela.querySelector<HTMLAnchorElement>('[aria-label="Abrir a internação de Maria da Silva"]')!.getAttribute('href')).toBe('/hospital/internacao/5');
    expect(tela.querySelector('[aria-label^="Imprimir a receita"]')).toBeNull();
    tela.querySelector<HTMLButtonElement>('[aria-label^="Informar o número"]')!.click();
    desenhar(fixture);
    const janela = fixture.debugElement.query(By.css('app-declaracao-obito')).componentInstance;
    janela.numero = '123';
    janela.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/consulta/1/declaracao-obito');
    expect(envio.request.body).toEqual({ numero: '123' });
    envio.flush(null);
    responder('/api/pronto-atendimento/saidas', pagina([]));
    fixture.destroy();
  });
});

describe('ConsultaComponent: alta com continuidade', () => {
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
  const FICHA = {
    id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-24T08:00:00', queixa: 'Dor', risco: 'VERDE', classificadoPor: null,
    paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
    pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
    avaliacao: 'Estável', diagnostico: 'Gripe', cid: null, orientacoes: null, conduta: null, transferenciaDestino: null, pedidoAmbulanciaId: null,
  };

  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const abrirAlta = () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(FICHA);
    fixture.detectChanges();
    const tela = fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
    tela.consulta.conduta = 'ALTA';
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/1/historico').flush(pagina([]));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    const alta: AltaComponent = fixture.debugElement.query(By.directive(AltaComponent)).componentInstance;
    return { fixture, tela, alta };
  };

  it('médico monta a receita, marca o retorno e a receita abre para imprimir', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { fixture, tela, alta } = abrirAlta();
    expect(tela.falta()).toContain('precisa voltar');

    alta.buscar('dip', 0).subscribe();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/consulta/medicamentos').flush(pagina([{ id: 5, nome: 'Dipirona', saldo: 0, controlado: false }]));
    alta.produtoId = 5;
    alta.comoUsar = '1 de 8 em 8 horas';
    alta.quantidade = 21;
    expect(tela.falta()).toContain('Falta adicionar');
    alta.adicionar();
    expect(alta.selo(tela.consulta.alta.receita[0])!.texto).toBe('Sem estoque hoje');
    alta.produtoId = 5;
    expect(alta.repetido()).toBe(true);
    alta.trocarModo();
    alta.nome = ' Vitamina X ';
    alta.comoUsar = '1 ao dia';
    alta.quantidade = 1;
    alta.adicionar();

    alta.escolherVolta('POSTO');
    http.expectOne((r) => r.url === '/api/retornos/postos').flush(pagina([{ id: 3, nome: 'Posto Central' }]));
    expect(tela.valido()).toBe(false);
    tela.consulta.alta.ate = hoje();
    expect(tela.valido()).toBe(true);

    tela.concluir(true);
    const envio = http.expectOne({ method: 'PUT', url: '/api/pronto-atendimento/consulta/1' });
    expect(envio.request.body.receita).toEqual([
      { produtoId: 5, medicamento: 'Dipirona', comoUsar: '1 de 8 em 8 horas', dias: null, quantidade: 21 },
      { produtoId: null, medicamento: 'Vitamina X', comoUsar: '1 ao dia', dias: null, quantidade: 1 }]);
    expect(envio.request.body.retorno).toEqual({ local: 'POSTO', unidadeSaudeId: 3, ate: hoje(), recado: null });
    expect(envio.request.body.alta).toBeUndefined();
    envio.flush(null);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta/1/receita').flush({
      paciente: 'Maria da Silva', nascimento: '1959-01-01', endereco: null, orientacoes: 'Repouso',
      receita: { emitidaEm: '2026-12-24T10:00:00', validaAte: '2027-01-23', prescritor: 'Dra. Teste', registroPrescritor: null, itens: envio.request.body.receita },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Retirar na farmácia até 23/01/2027');
    expect(fixture.nativeElement.textContent).toContain('O CRM não está no cadastro');
    TestBed.tick();
    expect(imprimir).toHaveBeenCalled();
    fixture.destroy();
  });

  it('sem retorno e sem receita, só dá alta', () => {
    const { fixture, tela, alta } = abrirAlta();
    alta.escolherVolta('NAO');
    expect(tela.valido()).toBe(true);
    tela.concluir();
    const envio = http.expectOne((r) => r.method === 'PUT');
    expect(envio.request.body).toMatchObject({ receita: [], retorno: null, transferencia: null });
    envio.flush(null);
    expect(fixture.componentInstance.imprimindo).toBeNull();
    fixture.destroy();
  });
});

describe('ConsultaComponent: medicação e transferência', () => {
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
  const MEDICACAO: Medicacao = {
    id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', alergias: 'dipirona', medicamento: 'Dipirona 500 mg/ml, injetável',
    dose: '1 ampola', via: 'INTRAVENOSA', status: 'PENDENTE', prescritoEm: '2026-12-24T08:32:00', prescritoPor: 'Dr. João', concluidoEm: null,
    concluidoPor: null, motivo: null, quantidade: null, lote: null,
  };
  const NECESSIDADES = {
    destino: 'HU Londrina', urgente: false, previstaPara: '2026-12-24T09:00:00', maca: true, oxigenio: false, enfermagem: false, acompanhante: true,
  };
  const FICHA = {
    id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: '2026-12-24T08:00:00', queixa: 'Dor', risco: 'LARANJA', classificadoPor: null,
    paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
    pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
    avaliacao: 'Estável', diagnostico: 'Infarto', cid: null, orientacoes: null, conduta: null, transferenciaDestino: null, pedidoAmbulanciaId: null,
  };

  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const fichaDe = (fixture: ComponentFixture<ConsultaComponent>) =>
    fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
  const abrirConsulta = (ficha: object) => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(ficha);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/1/historico').flush(pagina([]));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    return fixture;
  };

  it('médico só envia a prescrição com medicamento na lista', () => {
    const fixture = abrirConsulta(FICHA);
    const tela = fichaDe(fixture);
    tela.consulta.conduta = 'MEDICACAO';
    expect(tela.valido()).toBe(false);
    expect(tela.falta()).toBe('Adicione o medicamento.');
    expect(tela.rotuloConcluir()).toBe('Enviar para a enfermagem');
    tela.consulta.medicacoes.push({ produtoId: 5, medicamento: 'Dipirona', dose: '1 ampola', via: 'ORAL' });
    expect(tela.valido()).toBe(true);
    tela.concluir();
    const envio = http.expectOne((r) => r.method === 'PUT');
    expect(envio.request.body.medicacoes).toEqual([{ produtoId: 5, dose: '1 ampola', via: 'ORAL' }]);
    expect(envio.request.body.transferencia).toBeNull();
    envio.flush(null);
    fixture.destroy();
  });

  it('transferência com hora marcada exige a hora', () => {
    const fixture = abrirConsulta(FICHA);
    const tela = fichaDe(fixture);
    tela.consulta.conduta = 'TRANSFERENCIA';
    const t = tela.consulta.transferencia;
    expect(tela.falta()).toBe('Informe para onde o paciente vai.');
    t.destino = 'HU Londrina';
    expect(tela.valido()).toBe(true);
    t.urgente = false;
    expect(tela.falta()).toBe('Informe o dia e a hora da saída.');
    t.externa = true;
    expect(tela.valido()).toBe(true);
    expect(tela.rotuloConcluir()).toBe('Concluir');
    fixture.destroy();
  });

  it('na reavaliação volta o que foi pedido à ambulância e prescrito', () => {
    const fixture = abrirConsulta({ ...FICHA, conduta: 'TRANSFERENCIA', transferenciaDestino: 'HU Londrina', pedidoAmbulanciaId: 2 });
    http.expectOne('/api/pronto-atendimento/1/ambulancia').flush(
      { solicitadoEm: '2026-12-24T08:40:00', agendada: true, saiu: false, saidaPrevista: '2026-12-24T09:00:00', necessidades: NECESSIDADES });
    http.expectOne((r) => r.url === '/api/medicacoes' && r.params.get('atendimentoId') === '1').flush(pagina([MEDICACAO]));
    expect(fichaDe(fixture).consulta.transferencia).toEqual({ ...NECESSIDADES, externa: false });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Suspender');
    fixture.destroy();
  });
});

describe('ConsultaComponent: fila e atendimento', () => {
  const PRAZOS = [{ risco: 'VERMELHO', minutos: 0 }, { risco: 'LARANJA', minutos: 10 }, { risco: 'VERDE', minutos: 120 }];
  const ha = (minutos: number) => new Date(Date.now() - minutos * 60_000 - 5_000).toLocaleString('sv-SE').replace(' ', 'T');
  const item = (dados: Partial<ItemFila>): ItemFila => ({
    id: 1, senha: 'A001', pacienteId: 9, pacienteNome: 'Maria da Silva', status: 'AGUARDANDO_MEDICO', risco: 'LARANJA',
    queixa: 'Dor no peito', chegadaEm: ha(14), medicoId: null, medicoNome: null, chamadoEm: null, exames: 0, examesProntos: 0, ambulancia: null, noPapel: false, ...dados,
  });
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
  const FICHA = {
    id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: ha(14), queixa: 'Dor no peito', risco: 'LARANJA', classificadoPor: null,
    paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
    pressaoSistolica: 150, pressaoDiastolica: 90, batimentos: 98, respiracao: null, temperatura: 36.8, saturacao: 96, glicemia: null,
    avaliacao: null, diagnostico: null, cid: null, orientacoes: null, conduta: null,
  };

  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ chave: 'abc' }) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const responderFila = (itens: ItemFila[]) => {
    http.match('/api/prazos-risco').forEach((r) => r.flush(PRAZOS));
    http.match((r) => r.url === '/api/pronto-atendimento' && r.method === 'GET').forEach((r) => r.flush(pagina(itens)));
    http.match((r) => r.url === '/api/pronto-atendimento/saidas').forEach((r) => r.flush({ content: [], page: { size: 5, number: 0, totalElements: 0, totalPages: 0 } }));
    http.match('/api/pronto-atendimento/resumo').forEach((r) => r.flush({
      aguardandoClassificacao: 1, aguardandoMedico: 2, emAtendimento: 0, emObservacao: 0, aguardandoAmbulancia: 0, noPapel: 0, encerradosHoje: 0,
    }));
  };

  it('médico chama o próximo, vê a alergia e só dá alta com diagnóstico', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(null);
    fixture.detectChanges();
    responderFila([item({})]);
    const tela = fixture.componentInstance;
    tela.local = 'Sala 2';
    tela.chamarProximo();
    const chamada = http.expectOne('/api/pronto-atendimento/consulta/proximo');
    expect(chamada.request.body).toEqual({ destino: 'Sala 2' });
    chamada.flush(FICHA);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pronto-atendimento/1/historico').flush(pagina([
      { tipo: 'DISPENSACAO', data: '2026-12-01T10:00:00', titulo: 'Losartana 50 mg', detalhe: 'Para 30 dias' }]));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Alergias: dipirona');
    expect(fixture.nativeElement.textContent).toContain('Losartana 50 mg');

    const ficha = fixture.debugElement.query(By.directive(FichaConsultaComponent)).componentInstance as FichaConsultaComponent;
    const redesenhar = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
    const orientacoes = () => fixture.nativeElement.querySelector('#orientacoes');
    expect(ficha.falta()).toBe('Escolha o próximo passo do paciente.');
    expect(orientacoes()).toBeNull();
    ficha.consulta.conduta = 'ALTA';
    redesenhar();
    expect(orientacoes()).not.toBeNull();
    ficha.consulta.orientacoes = 'Repouso';
    ficha.consulta.conduta = 'OBSERVACAO';
    redesenhar();
    expect(orientacoes()).not.toBeNull();
    ficha.consulta.avaliacao = 'Estável';
    ficha.consulta.conduta = 'OBSERVACAO';
    expect(ficha.valido()).toBe(true);
    ficha.consulta.conduta = 'ALTA';
    expect(ficha.valido()).toBe(false);
    ficha.consulta.diagnostico = 'Gastrite';
    expect(ficha.falta()).toContain('precisa voltar');
    ficha.consulta.alta.volta = 'NAO';
    ficha.concluir();
    http.expectOne((r) => r.method === 'PUT').flush(null);
    expect(tela.ficha).toBeNull();
    fixture.destroy();
  });

  it('médico assume o paciente que está com outro', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(null);
    const desenhar = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
    desenhar();
    const tela = fixture.nativeElement as HTMLElement;
    http.expectOne((r) => r.params.get('status') === 'EM_OBSERVACAO,AGUARDANDO_AMBULANCIA')
      .flush(pagina([item({ id: 2, status: 'EM_OBSERVACAO', exames: 1, examesProntos: 1 })]));
    responderFila([]);
    responderFila([]);
    desenhar();
    const abas = [...tela.querySelectorAll<HTMLButtonElement>('.nav-link')].map((b) => b.textContent!.replace(/\s+/g, ' ').trim());
    expect(abas).toEqual(['Esperando médico 2', 'Observação e ambulância 0 Exame pronto', 'Com outro médico 0', 'Saídas desde ontem']);
    tela.querySelectorAll<HTMLButtonElement>('.nav-link')[2].click();
    desenhar();
    http.expectOne((r) => r.url === '/api/pronto-atendimento' && r.params.get('status') === 'EM_ATENDIMENTO')
      .flush(pagina([item({ status: 'EM_ATENDIMENTO', medicoId: 7, medicoNome: 'Dr. Teste' })]));
    responderFila([]);
    desenhar();
    tela.querySelector<HTMLButtonElement>('[aria-label="Assumir Maria da Silva"]')!.click();
    desenhar();
    const janela = tela.querySelector('app-assumir')!;
    expect(janela.textContent).toContain('Dr. Teste');
    janela.querySelector<HTMLButtonElement>('.btn-primary')!.click();
    const envio = http.expectOne('/api/pronto-atendimento/consulta/1/assumir');
    expect(envio.request.body).toEqual({ medicoAnteriorId: 7 });
    envio.flush(FICHA);
    desenhar();
    http.match((r) => r.url.endsWith('/historico')).forEach((r) => r.flush(pagina([])));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    expect(tela.querySelector('app-assumir')).toBeNull();
    expect(tela.textContent).toContain('Alergias: dipirona');
    fixture.destroy();
  });

  it('recusa de uma ação aparece na mensagem', () => {
    const fixture = TestBed.createComponent(ConsultaComponent);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/consulta').flush(null);
    const erro = vi.spyOn(TestBed.inject(ToastService), 'erro');
    fixture.componentInstance.chamarProximo();
    http.expectOne('/api/pronto-atendimento/consulta/proximo').flush(
      { detail: 'Não há ninguém esperando o médico' }, { status: 409, statusText: 'x' });
    expect(erro).toHaveBeenCalledWith('Não há ninguém esperando o médico');
    expect(fixture.componentInstance.salvando).toBe(false);
    fixture.destroy();
  });
});
