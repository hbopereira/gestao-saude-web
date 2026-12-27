import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { EmitirAtestadoComponent } from './emitir-atestado.component';

describe('EmitirAtestadoComponent', () => {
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

  it('o CID só vai para o atestado com a autorização', () => {
    const fixture = TestBed.createComponent(EmitirAtestadoComponent);
    fixture.componentRef.setInput('atendimentoId', 1);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.componentRef.setInput('chegadaEm', '2026-12-24T08:00:00');
    fixture.componentRef.setInput('cid', 'I21');
    fixture.detectChanges();
    const c = fixture.componentInstance;
    c.inicio = '2026-12-23';
    expect(c.valido()).toBe(false);
    c.inicio = '2026-12-24';
    c.dias = 2;
    c.salvar();
    const sem = http.expectOne('/api/documentos/atestados');
    expect(sem.request.body).toEqual({ atendimentoId: 1, dias: 2, inicio: '2026-12-24', cid: null, observacao: null });
    sem.flush({ detail: 'Falhou' }, { status: 400, statusText: 'x' });
    expect(c.erro).toBe('Falhou');
    c.autorizouCid = true;
    c.salvar();
    expect(http.expectOne('/api/documentos/atestados').request.body.cid).toBe('I21');
    fixture.destroy();
  });
});
