import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { DocumentosAtendimentoComponent } from './documentos-atendimento.component';

const pagina = (content: object[], totalPages = 1) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });

describe('DocumentosAtendimentoComponent', () => {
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

  const desenhar = (fixture: { changeDetectorRef: { markForCheck(): void }; detectChanges(): void }) => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const responder = (url: string, corpo: object | null) => http.match((r) => r.url === url).filter((r) => !r.cancelled).forEach((r) => r.flush(corpo));

  it('só quem assinou anula o atestado', () => {
    const fixture = TestBed.createComponent(DocumentosAtendimentoComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.componentRef.setInput('chegadaEm', '2026-12-24T08:00:00');
    fixture.detectChanges();
    const doc = { id: 1, tipo: 'ATESTADO', emitidoEm: '2026-12-24T10:00:00', emissorId: 2, emissor: 'Dra. Ana', dias: 2, especialidade: null, anuladoEm: null, motivoAnulacao: null };
    responder('/api/documentos', pagina([doc, { ...doc, id: 2, emissorId: 3 }, { ...doc, id: 3, anuladoEm: '2026-12-24T11:00:00', motivoAnulacao: 'Engano' }]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelectorAll('[aria-label="Anular Atestado"]').length).toBe(1);
    expect(tela.querySelectorAll('[aria-label^="Imprimir Atestado"]').length).toBe(2);
    expect(tela.textContent).toContain('Anulado: Engano');
    fixture.destroy();
  });
});
