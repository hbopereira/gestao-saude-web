import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { RegistrarLiquidoComponent } from './registrar-liquido.component';

describe('RegistrarLiquidoComponent', () => {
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

  it('registra o líquido só com tipo e quantidade certos', () => {
    const fixture = criar(RegistrarLiquidoComponent, { internacaoId: 5, paciente: 'Maria' });
    const c = fixture.componentInstance;
    c.quantidade = 300;
    expect(c.valido()).toBe(false);
    c.tipo = 'SORO';
    expect(c.valido()).toBe(true);
    c.quantidade = 5001;
    expect(c.valido()).toBe(false);
    c.quantidade = 300;
    c.medidoEm = '2026-12-24T10:00';
    c.salvar();
    const envio = http.expectOne('/api/internacoes/5/liquidos');
    expect(envio.request.body).toEqual({ tipo: 'SORO', quantidade: 300, medidoEm: '2026-12-24T10:00', observacao: null });
    envio.flush(null);
    fixture.destroy();
  });
});
