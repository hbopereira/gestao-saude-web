import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { IndicadoresComponent } from './indicadores.component';

describe('IndicadoresComponent', () => {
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

  it('mostra os indicadores e a falta de dados sem inventar número', () => {
    const tela = TestBed.createComponent(IndicadoresComponent);
    tela.detectChanges();
    responder('/api/indicadores-hospital', {
      atendimentos: 12, desistencias: 1, ocupacao: 42.5, diasInternado: null, altas: 0, destinos: [],
      chegadasPorDia: [], comCid: 0, diagnosticos: [], medicamentos: [], internacoesPorMes: [],
      espera: [{ risco: 'AMARELO', atendidos: 10, esperaMedia: 75, prazo: 60, noPrazo: 6 }],
    });
    const texto = atualizar(tela);
    expect(texto).toContain('6 de 10');
    expect(texto).toContain('1 h 15');
    expect(texto).toContain('acima do prazo');
    expect(texto).toContain('Nenhum atendimento no mês');
    expect(texto).toMatch(/Tempo médio internado\s*-/);
    expect(texto).toContain('Nenhum atendimento com CID no mês');
  });

  it('monta os gráficos do mês, com o nome do CID quando é conhecido', () => {
    const tela = TestBed.createComponent(IndicadoresComponent);
    tela.detectChanges();
    responder('/api/indicadores-hospital', {
      atendimentos: 40, desistencias: 0, ocupacao: null, diasInternado: null, altas: 0, espera: [], destinos: [{ destino: 'ALTA', quantidade: 40 }],
      chegadasPorDia: [{ dia: 'MONDAY', media: 7.5 }, { dia: 'SUNDAY', media: 0 }],
      comCid: 18, diagnosticos: [{ nome: 'A90', quantidade: 9 }, { nome: 'Q99', quantidade: 4 }, { nome: 'OUTROS', quantidade: 5 }],
      medicamentos: [{ nome: 'Dipirona 500 mg', quantidade: 12 }],
      internacoesPorMes: [{ mes: '2026-12', internacoes: 4, saidas: 3 }],
    });
    const texto = atualizar(tela);
    const c = tela.componentInstance;
    expect(texto).toContain('18 de 40 atendimentos têm o CID preenchido');
    expect(c.destinos.rotulos).toEqual(['Alta']);
    expect(c.porDia).toEqual({ rotulos: ['Seg', 'Dom'], series: [{ nome: 'Média por dia', valores: [7.5, 0] }] });
    expect(c.diagnosticos.rotulos).toEqual(['A90 Dengue', 'Q99', 'Outros']);
    expect(c.medicamentos.series[0].valores).toEqual([12]);
    expect(c.internacoes.rotulos).toEqual(['dez/26']);
    expect(c.internacoes.series.map((s) => s.valores)).toEqual([[4], [3]]);
  });
});
