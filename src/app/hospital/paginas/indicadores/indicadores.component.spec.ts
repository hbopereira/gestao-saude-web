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
      espera: [{ risco: 'AMARELO', atendidos: 10, esperaMedia: 75, prazo: 60, noPrazo: 6 }],
    });
    const texto = atualizar(tela);
    expect(texto).toContain('6 de 10');
    expect(texto).toContain('1 h 15');
    expect(texto).toContain('acima do prazo');
    expect(texto).toContain('Nenhum atendimento no mês');
    expect(texto).toMatch(/Tempo médio internado\s*-/);
  });
});
