import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { MedirSinaisComponent } from './medir-sinais.component';

describe('MedirSinaisComponent', () => {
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

  it('aceita só uma anotação ou só um sinal', () => {
    const fixture = TestBed.createComponent(MedirSinaisComponent);
    fixture.componentRef.setInput('internacaoId', 5);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.dados.anotacao = 'Dormiu bem';
    expect(c.valido()).toBe(true);
    c.dados.anotacao = null;
    c.dados.temperatura = 38.9;
    c.salvar();
    http.expectOne('/api/internacoes/5/sinais').flush({ alterados: 'Temperatura 38,9' });
  });
});
