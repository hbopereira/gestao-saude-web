import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { RegrasVisitaComponent } from './regras-visita.component';

describe('RegrasVisitaComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];

  beforeEach(() => {
    perfis = ['ENFERMAGEM'];
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const criar = <T>(tipo: Type<T>, entradas: Record<string, unknown> = {}): ComponentFixture<T> => {
    const fixture = TestBed.createComponent(tipo);
    Object.entries(entradas).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
    fixture.detectChanges();
    return fixture;
  };
  const responder = (url: string, corpo: object | null) => http.expectOne((r) => r.url === url).flush(corpo);

  it('administrador define ou apaga o horário das visitas', () => {
    const fixture = criar(RegrasVisitaComponent);
    responder('/api/visitas/regras', { inicio: null, fim: null, visitantes: 2 });
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(true);
    c.inicio = '16:00';
    expect(c.valido()).toBe(false);
    c.fim = '14:00';
    expect(c.valido()).toBe(false);
    c.inicio = '13:00';
    c.salvar();
    const envio = http.expectOne('/api/configuracao-hospital/visitas');
    expect(envio.request.body).toEqual({ inicio: '13:00', fim: '14:00', visitantes: 2 });
    envio.flush(null);
    fixture.destroy();
  });
});
