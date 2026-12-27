import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ProcedimentoComponent } from './procedimento.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const PNEUMONIA = { id: 7, codigo: '0303140151', nome: 'Pneumonia', registro: 'AIH' as const, ativo: true };

describe('ProcedimentoComponent', () => {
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

  it('cadastra o procedimento só com o código completo', () => {
    const tela = TestBed.createComponent(ProcedimentoComponent);
    tela.detectChanges();
    responder('/api/procedimentos', pagina([PNEUMONIA]));
    expect(atualizar(tela)).toContain('03.03.14.015-1');
    const c = tela.componentInstance;
    c.novo = { codigo: '03.01.06', nome: 'Atendimento', registro: 'BPA_CONSOLIDADO' };
    expect(c.valido()).toBe(false);
    c.novo.codigo = '03.01.06.002-9';
    c.salvar();
    responder('/api/procedimentos', {}, 'POST');
    responder('/api/procedimentos', pagina([]));
    expect(c.novo.codigo).toBe('');
  });
});
