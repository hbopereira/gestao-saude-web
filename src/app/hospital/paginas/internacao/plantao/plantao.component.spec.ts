import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { PlantaoComponent } from './plantao.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();

describe('PlantaoComponent', () => {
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

  it('quem passou o plantão não recebe o próprio', () => {
    const plantao = { id: 4, inicio: '2026-12-24T07:00:00', fim: '2026-12-24T19:00:00', recado: 'Olhar o leito 2', passadoEm: daqui(-5), passadoPorId: 2,
      passadoPor: 'Enf. Rita', recebidoEm: null, recebidoPor: null };
    const fixture = TestBed.createComponent(PlantaoComponent);
    fixture.detectChanges();
    responder('/api/plantoes/atual', { plantao, pacientes: [
      { leito: 'Leito 2', paciente: 'Maria', diagnostico: 'Pneumonia', alergias: null, situacao: 'ATENCAO', acontecimentos: 'Febre\nDipirona', fazer: null }] });
    responder('/api/plantoes', pagina([plantao]));
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.podeReceber()).toBe(false);
    expect(c.podePassar()).toBe(true);
    expect(c.recado).toBe('Olhar o leito 2');
    c.resumo!.plantao.passadoPorId = 9;
    expect(c.podeReceber()).toBe(true);
  });
});
