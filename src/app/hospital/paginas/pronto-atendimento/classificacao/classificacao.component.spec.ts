import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ToastService } from '../../../../templates/toast/toast.service';
import { ItemFila } from '../../../model/atendimento';
import { ClassificacaoComponent } from './classificacao.component';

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

describe('ClassificacaoComponent', () => {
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

  it('enfermagem só salva depois de escolher a cor', () => {
    const fixture = TestBed.createComponent(ClassificacaoComponent);
    fixture.detectChanges();
    responderFila([item({ risco: null, status: 'AGUARDANDO_CLASSIFICACAO' })]);
    const tela = fixture.componentInstance;
    tela.abrir(item({}));
    http.expectOne('/api/pronto-atendimento/1/ficha').flush({ ...FICHA, risco: null });
    fixture.detectChanges();
    expect(tela.valido()).toBe(false);
    tela.dados!.risco = 'AMARELO';
    tela.dados!.saturacao = 120;
    tela.salvar();
    http.expectOne('/api/pronto-atendimento/1/classificacao').flush(
      { detail: 'Saturação inválida', campos: { saturacao: 'deve ser menor ou igual a 100' } }, { status: 400, statusText: 'x' });
    expect(tela.campos['saturacao']).toBeTruthy();
    // O que foi digitado continua na tela
    expect(tela.dados!.saturacao).toBe(120);
    fixture.destroy();
  });

  it('salvar põe na fila do médico, e nada do papel aparece', () => {
    const fixture = TestBed.createComponent(ClassificacaoComponent);
    fixture.detectChanges();
    const filas = http.match((r) => r.url === '/api/pronto-atendimento');
    expect(filas[0].request.params.get('noPapel')).toBe('false');
    filas.forEach((r) => r.flush(pagina([item({})])));
    responderFila([]);
    fixture.detectChanges();
    const botoes = () => [...fixture.nativeElement.querySelectorAll('button')].map((b: HTMLElement) => b.textContent!.trim());
    expect(botoes().filter((b) => /chamar|classificar/i.test(b))).toEqual(['Chamar', 'Reclassificar']);
    expect(botoes().join()).not.toMatch(/ficha|papel/i);
    const tela = fixture.componentInstance;
    tela.abrir(item({}));
    http.expectOne('/api/pronto-atendimento/1/ficha').flush({ ...FICHA, peso: null, acidenteTrabalho: null });
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(botoes().join()).not.toMatch(/imprimir/i);
    expect(fixture.nativeElement.textContent).not.toContain('no papel');
    tela.dados!.peso = 62.5;
    tela.salvar();
    const envio = http.expectOne('/api/pronto-atendimento/1/classificacao');
    expect(envio.request.body.peso).toBe(62.5);
    envio.flush(null);
    expect(TestBed.inject(ToastService).mensagens()[0].texto).toContain('na fila do médico');
    fixture.detectChanges();
    responderFila([]);
    fixture.destroy();
  });
});
