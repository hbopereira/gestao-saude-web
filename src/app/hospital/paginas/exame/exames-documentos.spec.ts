import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { ItemSaida } from '../../model/alta';
import { Exame } from '../../model/exame';
import { DocumentosAtendimentoComponent } from '../documento/components/documentos-atendimento/documentos-atendimento.component';
import { EmitirAtestadoComponent } from '../documento/components/emitir-atestado/emitir-atestado.component';
import { FolhaInternacaoComponent } from '../internacao/components/folha-internacao/folha-internacao.component';
import { FichaConsultaComponent } from '../pronto-atendimento/components/ficha-consulta/ficha-consulta.component';
import { ConsultaComponent } from '../pronto-atendimento/consulta/consulta.component';
import { RecepcaoComponent } from '../pronto-atendimento/recepcao/recepcao.component';
import { InformarResultadoComponent } from './components/informar-resultado/informar-resultado.component';
import { PedirExameComponent } from './components/pedir-exame/pedir-exame.component';
import { ExameComponent } from './exame.component';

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

describe('Exames, documentos e óbito', () => {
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

  it('enfermagem vê o urgente, digita o resultado e não cancela', () => {
    perfis = ['ENFERMAGEM'];
    const fixture = TestBed.createComponent(ExameComponent);
    fixture.detectChanges();
    const lista = http.expectOne((r) => r.url === '/api/exames');
    expect(lista.request.params.get('status')).toBe('PEDIDO,FEITO');
    lista.flush(pagina([EXAME]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('Para fazer (1)');
    expect(tela.textContent).toContain('Urgente');
    expect(tela.textContent).toContain('Enfermaria, Leito 2');
    expect(tela.querySelector('[aria-label^="Cancelar"]')).toBeNull();

    tela.querySelector<HTMLButtonElement>('[aria-label^="Informar o resultado"]')!.click();
    desenhar(fixture);
    const janela: InformarResultadoComponent = fixture.debugElement.query(By.directive(InformarResultadoComponent)).componentInstance;
    responder('/api/exames/7/anexos', []);
    expect(janela.valido()).toBe(false);
    janela.resultado = ' Normal ';
    janela.prontoEm = '2026-12-24T09:00';
    janela.salvar();
    const envio = http.expectOne('/api/exames/7/resultado');
    expect(envio.request.body).toEqual({ resultado: 'Normal', prontoEm: '2026-12-24T09:00' });
    envio.flush(null);
    responder('/api/exames', pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Nenhum exame para fazer');
    fixture.destroy();
  });

  it('médico escolhe da lista, digita outro e não repete', () => {
    const fixture = TestBed.createComponent(PedirExameComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.detectChanges();
    responder('/api/tipos-exame/resumos', pagina([{ id: 1, nome: 'Hemograma' }, { id: 2, nome: 'Raio-X de tórax' }]));
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.alternar('Raio-X de tórax');
    c.texto = 'hemograma';
    c.adicionarTexto();
    responder('/api/tipos-exame/resumos', pagina([]));
    c.texto = ' Troponina ';
    c.adicionarTexto();
    c.texto = 'TROPONINA';
    c.adicionarTexto();
    responder('/api/tipos-exame/resumos', pagina([]));
    c.urgente = true;
    // Sem escolher quando, não dá para pedir
    expect(c.valido()).toBe(false);
    c.ondeFazer = 'Ivaiporã';
    c.quando = 'AGORA';
    c.salvar();
    const envio = http.expectOne('/api/exames');
    expect(envio.request.body).toEqual({ atendimentoId: 1, exames: ['Raio-X de tórax', 'Hemograma', 'Troponina'], motivo: null, urgente: true, depoisDaAlta: false, ondeFazer: null });
    envio.flush(null);
    fixture.destroy();
  });

  it('exame feito em outra cidade fica na aba própria e é achado pelo nome', () => {
    vi.useFakeTimers();
    perfis = ['ENFERMAGEM'];
    const fixture = TestBed.createComponent(ExameComponent);
    fixture.detectChanges();
    expect(http.expectOne((r) => r.url === '/api/exames').request.params.get('depoisDaAlta')).toBe('false');
    fixture.componentInstance.aba = 'depois';
    desenhar(fixture);
    const lista = http.expectOne((r) => r.url === '/api/exames' && r.params.get('depoisDaAlta') === 'true');
    lista.flush(pagina([{ ...EXAME, fazerAte: '2020-01-01', ondeFazer: 'Ivaiporã' }]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('em Ivaiporã, até 01/01/2020');
    expect(tela.textContent).toContain('Passou do prazo');
    fixture.componentInstance.busca = ' maria ';
    fixture.componentInstance.digitou();
    vi.advanceTimersByTime(300);
    desenhar(fixture);
    http.expectOne((r) => r.params.get('busca') === 'maria').flush(pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Nenhum exame deste paciente');
    fixture.destroy();
    vi.useRealTimers();
  });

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
    responder('/api/pronto-atendimento/saidas', pagina([]));
    desenhar(fixture);
    TestBed.tick();
    expect(tela.querySelector('app-folha-pedido-exame')!.textContent).toContain('Fazer em Ivaiporã, até 24/02/2027');
    expect(imprimir).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('o CID só vai para o atestado com a autorização', () => {
    const fixture = TestBed.createComponent(EmitirAtestadoComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.componentRef.setInput('chegadaEm', '2026-12-24T08:00:00');
    fixture.componentRef.setInput('cid', 'I21');
    fixture.detectChanges();
    const c = fixture.componentInstance;
    c.inicio = '2026-12-23';
    expect(c.valido()).toBe(false);
    c.inicio = '2026-12-24';
    c.dias = 2;
    c.salvar();
    const sem = http.expectOne('/api/documentos/atestados');
    expect(sem.request.body).toEqual({ atendimentoId: 1, dias: 2, inicio: '2026-12-24', cid: null, observacao: null });
    sem.flush({ detail: 'Falhou' }, { status: 400, statusText: 'x' });
    expect(c.erro).toBe('Falhou');
    c.autorizouCid = true;
    c.salvar();
    expect(http.expectOne('/api/documentos/atestados').request.body.cid).toBe('I21');
    fixture.destroy();
  });

  it('só quem assinou anula o atestado', () => {
    const fixture = TestBed.createComponent(DocumentosAtendimentoComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.componentRef.setInput('chegadaEm', '2026-12-24T08:00:00');
    fixture.detectChanges();
    const doc = { id: 1, tipo: 'ATESTADO', emitidoEm: '2026-12-24T10:00:00', emissorId: 2, emissor: 'Dra. Ana', dias: 2, especialidade: null, anuladoEm: null, motivoAnulacao: null };
    responder('/api/documentos', pagina([doc, { ...doc, id: 2, emissorId: 3 }, { ...doc, id: 3, anuladoEm: '2026-12-24T11:00:00', motivoAnulacao: 'Engano' }]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelectorAll('[aria-label="Anular Atestado"]').length).toBe(1);
    expect(tela.querySelectorAll('[aria-label^="Imprimir Atestado"]').length).toBe(2);
    expect(tela.textContent).toContain('Anulado: Engano');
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
    responder('/api/pronto-atendimento/saidas', pagina([SAIDA]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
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

  it('recepção emite só o comparecimento', () => {
    perfis = ['RECEPCAO'];
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.componentInstance.aba = 'saidas';
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
    responder('/api/prazos-risco', []);
    responder('/api/pronto-atendimento', pagina([]));
    responder('/api/pronto-atendimento/resumo', null);
    responder('/api/pronto-atendimento/saidas', pagina([SAIDA]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    tela.querySelector<HTMLButtonElement>('[aria-label^="Declaração de comparecimento"]')!.click();
    desenhar(fixture);
    const janela = fixture.debugElement.query(By.css('app-emitir-comparecimento')).componentInstance;
    janela.salvar();
    const envio = http.expectOne('/api/documentos/comparecimentos');
    expect(envio.request.body).toEqual({ atendimentoId: 1, entrada: '2026-12-24T08:00', saida: '2026-12-24T10:00' });
    envio.flush({ id: 9 });
    desenhar(fixture);
    http.expectOne('/api/documentos/comparecimentos/9').flush({ ...PAPEL, tipo: 'COMPARECIMENTO', entrada: '2026-12-24T08:00:00', saida: '2026-12-24T10:00:00' });
    desenhar(fixture);
    expect(tela.textContent).toContain('24/12/2026 08:00');
    fixture.destroy();
  });

  const cabecalho = {
    paciente: 'Maria', nascimento: '1959-01-01', cns: null, nomeMae: null, alergias: null, setor: 'Enfermaria', leito: 'Leito 2',
    internadaEm: '2026-12-23T08:00:00', encerradaEm: null, diagnostico: 'Pneumonia', cid: null,
  };
  const abrirFolha = (tipo: string) => {
    const fixture = TestBed.createComponent(FolhaInternacaoComponent);
    fixture.componentRef.setInput('internacaoId', 5);
    fixture.componentRef.setInput('tipo', tipo);
    fixture.detectChanges();
    return fixture;
  };

  it('a prescrição sai com um horário por linha para rubricar', () => {
    const fixture = abrirFolha('prescricao');
    const remedio = { nome: 'Ceftriaxona', dose: '1 g', via: 'INTRAVENOSA', cadaHoras: 12, seNecessario: false, condicao: null, horarios: ['2026-12-24T08:00:00', '2026-12-24T20:00:00'] };
    responder('/api/internacoes/5/impressos/prescricao', {
      cabecalho, impressaEm: '2026-12-24T07:00:00', cuidados: 'Dieta leve', sinaisCadaHoras: 6, assinaturas: [{ nome: 'Dra. Ana', registro: 'CRM 1' }],
      medicamentos: [remedio, { ...remedio, nome: 'Dipirona', cadaHoras: 6, seNecessario: true, condicao: 'se tiver febre', horarios: [] }],
    });
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelectorAll('tbody tr').length).toBe(3);
    expect(tela.textContent).toContain('de 12 em 12 horas');
    expect(tela.textContent).toContain('se precisar: se tiver febre, no máximo de 6 em 6 horas');
    expect(tela.textContent).toContain('Dra. Ana');
    fixture.destroy();
  });

  it('a evolução espera o período antes de imprimir', () => {
    const fixture = abrirFolha('evolucao');
    responder('/api/internacoes/5/impressos/evolucao', { cabecalho, inicio: '2026-12-24', fim: '2026-12-24',
      registros: [{ tipo: 'EXAME', quando: '2026-12-24T09:00:00', autor: { nome: 'Enf. Rita', registro: null }, texto: 'Hemograma: Normal' }],
      liquidos: [{ dia: '2026-12-24', inicio: '2026-12-24T07:00:00', fim: '2026-12-25T07:00:00', entrou: 700, saiu: 900, saldo: -200 }] });
    desenhar(fixture);
    TestBed.tick();
    expect(imprimir).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Hemograma: Normal');
    expect(fixture.nativeElement.textContent).toContain('24/12 07:00 a 25/12 07:00');
    fixture.componentInstance.fim = '2020-01-01';
    expect(fixture.componentInstance.periodoValido()).toBe(false);
    fixture.destroy();
  });
});
