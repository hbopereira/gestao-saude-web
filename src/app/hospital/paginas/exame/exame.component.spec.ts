import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { Exame } from '../../model/exame';
import { InformarResultadoComponent } from './components/informar-resultado/informar-resultado.component';
import { ExameComponent } from './exame.component';

const pagina = (content: object[], totalPages = 1) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });
const EXAME: Exame = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', setor: 'Enfermaria', leito: 'Leito 2', nome: 'Hemograma', motivo: 'Febre',
  urgente: true, status: 'PEDIDO', pedidoEm: '2026-12-24T08:00:00', pedidoPor: 'Dra. Ana', fazerAte: null, ondeFazer: null, feitoEm: null, prontoEm: null, resultado: null,
  resultadoPorId: null, resultadoPor: null, motivoEncerrado: null, anexos: 0,
};

describe('ExameComponent', () => {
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

  it('enfermagem vê o urgente, digita o resultado e não cancela', () => {
    perfis = ['ENFERMAGEM'];
    const fixture = TestBed.createComponent(ExameComponent);
    fixture.detectChanges();
    const lista = http.expectOne((r) => r.url === '/api/exames');
    expect(lista.request.params.get('status')).toBe('PEDIDO,FEITO');
    lista.flush(pagina([EXAME]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('Para fazer (1)');
    expect(tela.textContent).toContain('Urgente');
    expect(tela.textContent).toContain('Enfermaria, Leito 2');
    expect(tela.querySelector('[aria-label^="Cancelar"]')).toBeNull();

    tela.querySelector<HTMLButtonElement>('[aria-label^="Informar o resultado"]')!.click();
    desenhar(fixture);
    const janela: InformarResultadoComponent = fixture.debugElement.query(By.directive(InformarResultadoComponent)).componentInstance;
    responder('/api/exames/7/anexos', []);
    expect(janela.valido()).toBe(false);
    janela.resultado = ' Normal ';
    janela.prontoEm = '2026-12-24T09:00';
    janela.salvar();
    const envio = http.expectOne('/api/exames/7/resultado');
    expect(envio.request.body).toEqual({ resultado: 'Normal', prontoEm: '2026-12-24T09:00' });
    envio.flush(null);
    responder('/api/exames', pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Nenhum exame para fazer');
    fixture.destroy();
  });

  it('exame feito em outra cidade fica na aba própria e é achado pelo nome', () => {
    vi.useFakeTimers();
    perfis = ['ENFERMAGEM'];
    const fixture = TestBed.createComponent(ExameComponent);
    fixture.detectChanges();
    expect(http.expectOne((r) => r.url === '/api/exames').request.params.get('depoisDaAlta')).toBe('false');
    fixture.componentInstance.aba = 'depois';
    desenhar(fixture);
    const lista = http.expectOne((r) => r.url === '/api/exames' && r.params.get('depoisDaAlta') === 'true');
    lista.flush(pagina([{ ...EXAME, fazerAte: '2020-01-01', ondeFazer: 'Ivaiporã' }]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('em Ivaiporã, até 01/01/2020');
    expect(tela.textContent).toContain('Passou do prazo');
    fixture.componentInstance.busca = ' maria ';
    fixture.componentInstance.digitou();
    vi.advanceTimersByTime(300);
    desenhar(fixture);
    http.expectOne((r) => r.params.get('busca') === 'maria').flush(pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Nenhum exame deste paciente');
    fixture.destroy();
    vi.useRealTimers();
  });
});
