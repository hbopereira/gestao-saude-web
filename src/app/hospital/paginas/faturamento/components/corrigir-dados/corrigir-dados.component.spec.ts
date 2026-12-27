import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CorrigirDadosComponent } from './corrigir-dados.component';

describe('CorrigirDadosComponent', () => {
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

  it('completa só os dados do SUS do paciente', () => {
    const tela = TestBed.createComponent(CorrigirDadosComponent);
    tela.componentRef.setInput('tipo', 'PACIENTE');
    tela.componentRef.setInput('id', 1);
    tela.componentRef.setInput('nome', 'João Pereira');
    tela.detectChanges();
    responder('/api/faturamento/pacientes/1', { sexo: null, racaCor: null, etnia: null, nacionalidade: null, municipioId: null });
    atualizar(tela);
    const c = tela.componentInstance;
    Object.assign(c.paciente, { sexo: 'MASCULINO', racaCor: 'INDIGENA', municipioId: 4108551 });
    expect(c.valido()).toBe(false);
    c.paciente.etnia = 'Kaingang';
    expect(c.valido()).toBe(true);
    c.salvar();
    expect(responder('/api/faturamento/pacientes/1', null, 'PUT').body).toEqual({
      sexo: 'MASCULINO', racaCor: 'INDIGENA', etnia: 'Kaingang', nacionalidade: 'BRASILEIRA', municipioId: 4108551,
    });
  });
});
