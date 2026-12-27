import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { LimitesSinaisComponent } from './limites-sinais.component';

describe('LimitesSinaisComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];

  beforeEach(() => {
    perfis = ['MEDICO', 'ENFERMAGEM'];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const responder = (url: string, corpo: object) => http.expectOne((r) => r.url === url).flush(corpo);

  it('grava só os limites que mudaram', () => {
    const fixture = TestBed.createComponent(LimitesSinaisComponent);
    fixture.detectChanges();
    const limite = { id: 1, faixa: 'ADULTO', sinal: 'TEMPERATURA', minimo: 35, maximo: 38 };
    responder('/api/limites-sinais', [limite, { ...limite, id: 2, faixa: 'CRIANCA', minimo: null, maximo: null }]);
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.faixas[1].limites[0].maximo = 37.8;
    c.salvar();
    const envio = http.expectOne('/api/limites-sinais/2');
    expect(envio.request.body).toEqual({ minimo: null, maximo: 37.8 });
    envio.flush({ ...limite, id: 2, minimo: null, maximo: 37.8 });
    expect(c.valido()).toBe(false);
  });
});
