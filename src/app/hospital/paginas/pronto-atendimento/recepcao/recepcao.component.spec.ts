import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { ItemSaida } from '../../../model/alta';
import { ItemFila } from '../../../model/atendimento';
import { FilaComponent } from '../components/fila/fila.component';
import { RecepcaoComponent } from './recepcao.component';

describe('RecepcaoComponent: comparecimento', () => {
  const pagina = (content: object[], totalPages = 1) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });
  const SAIDA: ItemSaida = {
    id: 1, senha: 'A001', pacienteNome: 'Maria da Silva', conduta: 'OBITO', destino: null, chegadaEm: '2026-12-24T08:00:00',
    encerradoEm: '2026-12-24T10:00:00', comReceita: false, digitadoPor: null, internacaoId: 5, semDeclaracaoObito: true, comPedidoExame: false, chegouEm: null,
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
});

describe('RecepcaoComponent: fila', () => {
  const PRAZOS = [{ risco: 'VERMELHO', minutos: 0 }, { risco: 'LARANJA', minutos: 10 }, { risco: 'VERDE', minutos: 120 }];
  const ha = (minutos: number) => new Date(Date.now() - minutos * 60_000 - 5_000).toLocaleString('sv-SE').replace(' ', 'T');
  const item = (dados: Partial<ItemFila>): ItemFila => ({
    id: 1, senha: 'A001', pacienteId: 9, pacienteNome: 'Maria da Silva', status: 'AGUARDANDO_MEDICO', risco: 'LARANJA',
    queixa: 'Dor no peito', chegadaEm: ha(14), medicoId: null, medicoNome: null, chamadoEm: null, exames: 0, examesProntos: 0, ambulancia: null, noPapel: false, ...dados,
  });
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });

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

  it('recepção marca só quem passou do prazo e gera a senha', () => {
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
    // O último que chegou vem no topo
    expect(http.match((r) => r.url === '/api/pronto-atendimento' && r.params.get('recentes') !== 'true')).toEqual([]);
    responderFila([item({}), item({ id: 2, senha: 'A002', risco: 'VERDE' }), item({ id: 3, senha: 'A003', risco: null, status: 'AGUARDANDO_CLASSIFICACAO' })]);
    fixture.detectChanges();
    const linhas = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((l: any) => l.textContent as string);
    expect(linhas[0]).toContain('14 min, atrasado');
    expect(linhas[0]).toContain('prazo 10 min');
    expect(linhas[1]).not.toContain('atrasado');
    expect(linhas[2]).toContain('A classificar');

    const tela = fixture.componentInstance;
    expect(tela.valido()).toBe(false);
    tela.pacienteId = 9;
    tela.queixa = ' Febre ';
    tela.receber();
    const envio = http.expectOne((r) => r.method === 'POST');
    expect(envio.request.body).toEqual({ pacienteId: 9, queixa: 'Febre', noPapel: false });
    const fila = fixture.debugElement.query(By.directive(FilaComponent)).componentInstance as FilaComponent;
    fila.lista.pagina = 1;
    envio.flush({ id: 4, senha: 'A004' });
    expect(fila.lista.pagina).toBe(0);
    responderFila([]);
    expect(tela.pacienteId).toBeNull();
    expect(tela.imprimindo).toBeNull();
    fixture.destroy();
  });

  it('no papel, diz onde a ficha ficou e avisa da antiga que ninguém digitou', () => {
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
    responderFila([item({ noPapel: true })]);
    fixture.detectChanges();
    const linha = fixture.nativeElement.querySelector('tbody tr').textContent as string;
    expect(linha).toContain('No papel');
    expect(linha).not.toContain('atrasado');

    const tela = fixture.componentInstance;
    tela.pacienteId = 9;
    tela.queixa = 'Febre';
    tela.noPapel = true;
    tela.receber();
    const envio = http.expectOne((r) => r.method === 'POST');
    expect(envio.request.body.noPapel).toBe(true);
    envio.flush({ id: 4, senha: 'A004', fichaPendente: 'A001' });
    responderFila([]);
    const mensagens = TestBed.inject(ToastService).mensagens().map((m) => m.texto).join(' ');
    expect(mensagens).toContain('Fichas para digitar');
    expect(mensagens).toContain('senha A001, ainda não foi digitada');
    // A próxima pessoa pode não ser no papel
    expect(tela.noPapel).toBe(false);
    fixture.destroy();
  });

  it('gera a senha e imprime a ficha com os sinais em branco', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const ficha = {
      senha: 'A004', chegadaEm: ha(0), nome: 'Maria da Silva', cns: null, dataNascimento: '1959-01-01', nomeMae: null, endereco: null,
      telefone: null, municipio: null, uf: null, queixa: 'Febre', alergias: null, risco: null, classificadoPor: null, peso: null, acidenteTrabalho: null,
      pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
    };
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
    responderFila([item({ noPapel: true })]);
    const desenhar = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      TestBed.tick();
    };
    const raiz: HTMLElement = fixture.nativeElement;
    fixture.componentInstance.pacienteId = 9;
    fixture.componentInstance.queixa = 'Febre';
    desenhar();
    // Cada opção libera um botão só
    const gerar = () => [...raiz.querySelectorAll<HTMLButtonElement>('button')].filter((b) => b.textContent!.includes('Gerar senha'));
    expect(gerar().map((b) => b.disabled)).toEqual([false, true]);
    fixture.componentInstance.noPapel = true;
    desenhar();
    expect(gerar().map((b) => b.disabled)).toEqual([true, false]);
    gerar()[1].click();
    http.expectOne((r) => r.method === 'POST').flush({ id: 4, senha: 'A004' });
    responderFila([item({ noPapel: true })]);
    desenhar();
    http.expectOne('/api/pronto-atendimento/4/ficha-recepcao').flush(ficha);
    desenhar();
    const texto = raiz.querySelector('.ficha')!.textContent!;
    expect(texto).toContain('A004');
    expect(texto).toContain('___/___');
    expect([...raiz.querySelectorAll('.ficha .caixa')].every((c) => c.textContent === '')).toBe(true);
    expect(print).toHaveBeenCalledTimes(1);

    // Volta para a recepção e imprime de novo pela fila
    [...raiz.querySelectorAll('button')].find((b) => b.textContent!.includes('Voltar'))!.click();
    desenhar();
    expect(raiz.querySelector('.ficha')).toBeNull();
    raiz.querySelector<HTMLButtonElement>('[aria-label="Imprimir a ficha de Maria da Silva"]')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/1/ficha-recepcao').flush(ficha);
    desenhar();
    expect(print).toHaveBeenCalledTimes(2);
    print.mockRestore();
    fixture.destroy();
  });

  it('passa para o papel só quem ainda espera, e já imprime a ficha', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
    const fila = [item({}), item({ id: 2, status: 'EM_ATENDIMENTO' }), item({ id: 3, noPapel: true })];
    responderFila(fila);
    fixture.detectChanges();
    const linhas = [...fixture.nativeElement.querySelectorAll('tbody tr')] as HTMLElement[];
    const tem = (texto: string) => linhas.map((l) => [...l.querySelectorAll('button')].some((b) => b.textContent!.trim() === texto));
    expect(tem('Passar para o papel')).toEqual([true, false, false]);
    expect(tem('Ficha')).toEqual([false, false, true]);

    const tela = fixture.componentInstance;
    tela.passarParaPapel(fila[0]);
    http.expectOne('/api/pronto-atendimento/1/passar-para-papel').flush({ detail: 'mudou' }, { status: 409, statusText: 'x' });
    responderFila(fila);
    expect(tela.imprimindo).toBeNull();
    linhas[0].querySelector<HTMLButtonElement>('[aria-label="Passar Maria da Silva para o papel"]')!.click();
    http.expectOne('/api/pronto-atendimento/1/passar-para-papel').flush(null);
    responderFila([]);
    expect(tela.imprimindo).toBe(1);
    fixture.destroy();
  });
});
