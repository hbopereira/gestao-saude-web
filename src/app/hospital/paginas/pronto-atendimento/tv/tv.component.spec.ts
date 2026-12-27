import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { TvComponent } from './tv.component';

const ha = (minutos: number) => new Date(Date.now() - minutos * 60_000 - 5_000).toLocaleString('sv-SE').replace(' ', 'T');

describe('TvComponent', () => {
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

  it('TV fala só as chamadas novas, na ordem', () => {
    const fixture = TestBed.createComponent(TvComponent);
    const tela = fixture.componentInstance;
    const falas: string[] = [];
    (tela as any).falar = (texto: string) => falas.push(texto);
    const c = (id: number, nome: string) => ({ id, senha: 'A00' + id, nome, destino: 'Consultório 1', chamadoEm: ha(0) });
    // O que já estava na tela ao ligar não é falado
    tela.receber([c(1, 'Ana')]);
    tela.receber([c(3, 'José'), c(2, 'Maria'), c(1, 'Ana')]);
    tela.receber([c(3, 'José'), c(2, 'Maria'), c(1, 'Ana')]);
    expect(falas).toEqual(['Senha A 0 0 2. Maria. Consultório 1', 'Senha A 0 0 3. José. Consultório 1']);
    expect(tela.atual!.nome).toBe('José');
    fixture.destroy();
  });
});
