import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { FaturamentoComponent } from './faturamento.component';
import { ItemAih } from './model/faturamento';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const RESUMO = {
  atendimentos: 10, prontos: 7, internacoesComAlta: 2, procedimentoAtendimento: null, pacientes: 2, profissionais: 1, atendimentosSemCid: 1, aihs: {},
};

describe('FaturamentoComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const responder = (url: string, corpo: object | null, metodo = 'GET') => {
    const r = http.expectOne((q) => q.url === url && q.method === metodo);
    r.flush(corpo);
    return r.request;
  };
  const atualizar = (tela: ComponentFixture<unknown>) => {
    tela.changeDetectorRef.markForCheck();
    tela.detectChanges();
    return tela.nativeElement.textContent as string;
  };

  it('mostra os números do mês, o que falta e as internações', () => {
    const tela = TestBed.createComponent(FaturamentoComponent);
    tela.detectChanges();
    responder('/api/faturamento/resumo', RESUMO);
    const item: ItemAih = { internacaoId: 5, paciente: 'Maria da Silva', internadaEm: '2020-01-01T10:00:00', encerradaEm: '2020-01-03T10:00:00', numero: null, situacao: 'VENCIDA' };
    responder('/api/faturamento/internacoes', pagina([item]));
    responder('/api/faturamento/pendencias/PACIENTE', pagina([{ id: 1, nome: 'João Pereira', quando: null, diagnostico: null, quantidade: 3 }]));
    const texto = atualizar(tela);
    expect(texto).toContain('Escolha com que procedimento');
    expect(texto).toContain('João Pereira');
    expect(texto).toContain('Prazo perdido');
    expect(texto).toContain('abril de 2020');

    tela.componentInstance.mudarMes('2026-10');
    expect(responder('/api/faturamento/resumo', RESUMO).params.get('mes')).toBe('2026-10');
    responder('/api/faturamento/internacoes', pagina([]));
    atualizar(tela);
    expect(responder('/api/faturamento/pendencias/PACIENTE', pagina([])).params.get('mes')).toBe('2026-10');
  });
});
