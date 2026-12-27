import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { ItemFila } from '../../model/atendimento';
import { ClassificacaoComponent } from './classificacao/classificacao.component';
import { AtendidoPapelComponent } from './components/atendido-papel/atendido-papel.component';
import { FichaConsultaComponent } from './components/ficha-consulta/ficha-consulta.component';
import { ConsultaComponent } from './consulta/consulta.component';
import { RecepcaoComponent } from './recepcao/recepcao.component';
import { TvComponent } from './tv/tv.component';

const PRAZOS = [{ risco: 'VERMELHO', minutos: 0 }, { risco: 'LARANJA', minutos: 10 }, { risco: 'VERDE', minutos: 120 }];
const ha = (minutos: number) => new Date(Date.now() - minutos * 60_000 - 5_000).toLocaleString('sv-SE').replace(' ', 'T');
const item = (dados: Partial<ItemFila>): ItemFila => ({
  id: 1, senha: 'A001', pacienteId: 9, pacienteNome: 'Maria da Silva', status: 'AGUARDANDO_MEDICO', risco: 'LARANJA',
  queixa: 'Dor no peito', chegadaEm: ha(14), medicoId: null, medicoNome: null, chamadoEm: null, exames: 0, examesProntos: 0, ambulancia: null, ...dados,
});
const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const FICHA = {
  id: 1, senha: 'A001', status: 'EM_ATENDIMENTO', chegadaEm: ha(14), queixa: 'Dor no peito', risco: 'LARANJA', classificadoPor: null,
  paciente: { id: 9, nome: 'Maria da Silva', cpf: null, cns: null, dataNascimento: '1959-01-01', alergias: 'dipirona' },
  pressaoSistolica: 150, pressaoDiastolica: 90, batimentos: 98, respiracao: null, temperatura: 36.8, saturacao: 96, glicemia: null,
  avaliacao: null, diagnostico: null, cid: null, orientacoes: null, conduta: null,
};

describe('Pronto-atendimento', () => {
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
      aguardandoClassificacao: 1, aguardandoMedico: 2, emAtendimento: 0, emObservacao: 0, aguardandoAmbulancia: 0, encerradosHoje: 0,
    }));
  };

  it('recepção marca só quem passou do prazo e gera a senha', () => {
    const fixture = TestBed.createComponent(RecepcaoComponent);
    fixture.detectChanges();
    http.expectOne('/api/tv/chave').flush({ chave: 'abc' });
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
    expect(envio.request.body).toEqual({ pacienteId: 9, queixa: 'Febre' });
    envio.flush({ id: 4, senha: 'A004' });
    responderFila([]);
    expect(tela.pacienteId).toBeNull();
    fixture.destroy();
  });

  it('enfermagem só salva depois de escolher a cor', () => {
    const fixture = TestBed.createComponent(ClassificacaoComponent);
    fixture.detectChanges();
    responderFila([item({ risco: null, status: 'AGUARDANDO_CLASSIFICACAO' })]);
    const tela = fixture.componentInstance;
    tela.abrir(item({}));
    http.expectOne('/api/pronto-atendimento/1/ficha').flush({ ...FICHA, risco: null });
    fixture.detectChanges();
    expect(tela.valido()).toBe(false);
    tela.escolher('AMARELO');
    tela.dados!.saturacao = 120;
    tela.salvar();
    http.expectOne('/api/pronto-atendimento/1/classificacao').flush(
      { detail: 'Saturação inválida', campos: { saturacao: 'deve ser menor ou igual a 100' } }, { status: 400, statusText: 'x' });
    expect(tela.campos['saturacao']).toBeTruthy();
    // O que foi digitado continua na tela
    expect(tela.dados!.saturacao).toBe(120);
    fixture.destroy();
  });

  it('salva e abre a ficha de papel para imprimir', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const fixture = TestBed.createComponent(ClassificacaoComponent);
    fixture.detectChanges();
    responderFila([item({})]);
    const tela = fixture.componentInstance;
    tela.abrir(item({}));
    http.expectOne('/api/pronto-atendimento/1/ficha').flush({ ...FICHA, peso: null, acidenteTrabalho: null });
    tela.dados!.peso = 62.5;
    tela.salvar(true);
    const envio = http.expectOne('/api/pronto-atendimento/1/classificacao');
    expect(envio.request.body.peso).toBe(62.5);
    envio.flush(null);
    fixture.detectChanges();
    http.expectOne('/api/pronto-atendimento/1/ficha-impressa').flush({
      ...FICHA, nome: 'Maria da Silva', cns: null, dataNascimento: '1959-01-01', nomeMae: 'Ana', endereco: null, telefone: null,
      municipio: null, uf: null, alergias: 'dipirona', peso: 62.5, acidenteTrabalho: false, classificadoPor: 'Enfermeira',
    });
    fixture.detectChanges();
    TestBed.tick();
    const texto = fixture.nativeElement.querySelector('.ficha').textContent as string;
    expect(texto).toContain('62,5 kg');
    expect(texto).toContain('X2. Muito urgente');
    expect(texto).toContain('XNão');
    // Maior de idade não leva o nome da mãe; o que não foi medido fica para preencher à mão
    expect(texto).not.toContain('Ana');
    expect(texto).toContain('____ irpm');
    expect(print).toHaveBeenCalled();
    print.mockRestore();
    fixture.destroy();
  });

  it('atendido no papel só registra completo e volta para a fila', () => {
    const fixture = TestBed.createComponent(ClassificacaoComponent);
    fixture.detectChanges();
    responderFila([item({})]);
    fixture.componentInstance.noPapel = item({});
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const tela = fixture.debugElement.query(By.directive(AtendidoPapelComponent)).componentInstance as AtendidoPapelComponent;
    tela.medicoId = 5;
    tela.dia = '2026-12-20';
    tela.diagnostico = ' Gripe ';
    tela.conduta = 'ALTA';
    expect(tela.valido()).toBe(false);
    tela.hora = '10:30';
    expect(tela.valido()).toBe(true);
    tela.conduta = 'TRANSFERENCIA';
    expect(tela.valido()).toBe(false);
    tela.conduta = 'ALTA';
    tela.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/1/papel');
    expect(envio.request.body).toEqual({
      medicoId: 5, atendidoEm: '2026-12-20T10:30', avaliacao: null, diagnostico: 'Gripe', cid: null, conduta: 'ALTA', transferencia: null,
    });
    envio.flush(null);
    fixture.detectChanges();
    responderFila([]);
    expect(fixture.componentInstance.noPapel).toBeNull();
    fixture.destroy();
  });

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
    ficha.consulta.avaliacao = 'Estável';
    ficha.consulta.conduta = 'OBSERVACAO';
    expect(ficha.valido()).toBe(true);
    ficha.consulta.conduta = 'ALTA';
    expect(ficha.valido()).toBe(false);
    ficha.consulta.diagnostico = 'Gastrite';
    expect(ficha.faltaNaAlta()).toContain('precisa voltar');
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
    http.expectOne((r) => r.url === '/api/pronto-atendimento' && r.params.get('status') === 'EM_ATENDIMENTO')
      .flush(pagina([item({ status: 'EM_ATENDIMENTO', medicoId: 7, medicoNome: 'Dr. Teste' })]));
    responderFila([]);
    desenhar();
    const tela = fixture.nativeElement as HTMLElement;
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

  it('TV fala só as chamadas novas, na ordem', () => {
    const fixture = TestBed.createComponent(TvComponent);
    const tela = fixture.componentInstance;
    const falas: string[] = [];
    (tela as any).falar = (texto: string) => falas.push(texto);
    const c = (id: number, nome: string) => ({ id, senha: 'A00' + id, nome, destino: 'Consultório 1', chamadoEm: ha(0) });
    // O que já estava na tela ao ligar não é falado
    tela.receber([c(1, 'Ana')]);
    tela.receber([c(3, 'José'), c(2, 'Maria'), c(1, 'Ana')]);
    tela.receber([c(3, 'José'), c(2, 'Maria'), c(1, 'Ana')]);
    expect(falas).toEqual(['Senha A 0 0 2. Maria. Consultório 1', 'Senha A 0 0 3. José. Consultório 1']);
    expect(tela.atual!.nome).toBe('José');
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
