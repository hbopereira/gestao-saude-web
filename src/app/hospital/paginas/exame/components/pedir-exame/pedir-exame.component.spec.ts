import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { PedirExameComponent } from './pedir-exame.component';

const pagina = (content: object[], totalPages = 1) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });

describe('PedirExameComponent', () => {
  let http: HttpTestingController;
  let perfis: string[];
  let imprimir: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    perfis = ['MEDICO'];
    localStorage.clear();
    imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    imprimir.mockClear();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: (p: string[]) => p.some((x) => perfis.includes(x)) } }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const responder = (url: string, corpo: object | null) => http.match((r) => r.url === url).filter((r) => !r.cancelled).forEach((r) => r.flush(corpo));

  it('médico escolhe da lista, digita outro e não repete', () => {
    const fixture = TestBed.createComponent(PedirExameComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.detectChanges();
    responder('/api/tipos-exame/resumos', pagina([{ id: 1, nome: 'Hemograma' }, { id: 2, nome: 'Raio-X de tórax' }]));
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.alternar('Raio-X de tórax');
    c.texto = 'hemograma';
    c.adicionarTexto();
    responder('/api/tipos-exame/resumos', pagina([]));
    c.texto = ' Troponina ';
    c.adicionarTexto();
    c.texto = 'TROPONINA';
    c.adicionarTexto();
    responder('/api/tipos-exame/resumos', pagina([]));
    c.urgente = true;
    // Sem escolher quando, não dá para pedir
    expect(c.valido()).toBe(false);
    c.ondeFazer = 'Ivaiporã';
    c.quando = 'AGORA';
    c.salvar();
    const envio = http.expectOne('/api/exames');
    expect(envio.request.body).toEqual({ atendimentoId: 1, exames: ['Raio-X de tórax', 'Hemograma', 'Troponina'], motivo: null, urgente: true, depoisDaAlta: false, ondeFazer: null });
    envio.flush(null);
    fixture.destroy();
  });
});
