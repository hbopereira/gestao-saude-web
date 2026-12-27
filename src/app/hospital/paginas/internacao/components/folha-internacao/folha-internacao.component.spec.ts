import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { FolhaInternacaoComponent } from './folha-internacao.component';

describe('FolhaInternacaoComponent', () => {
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
  const cabecalho = {
    paciente: 'Maria', nascimento: '1959-01-01', cns: null, nomeMae: null, alergias: null, setor: 'Enfermaria', leito: 'Leito 2',
    internadaEm: '2026-12-23T08:00:00', encerradaEm: null, diagnostico: 'Pneumonia', cid: null,
  };
  const abrirFolha = (tipo: string) => {
    const fixture = TestBed.createComponent(FolhaInternacaoComponent);
    fixture.componentRef.setInput('internacaoId', 5);
    fixture.componentRef.setInput('tipo', tipo);
    fixture.detectChanges();
    return fixture;
  };

  it('a prescrição sai com um horário por linha para rubricar', () => {
    const fixture = abrirFolha('prescricao');
    const remedio = { nome: 'Ceftriaxona', dose: '1 g', via: 'INTRAVENOSA', cadaHoras: 12, seNecessario: false, condicao: null, horarios: ['2026-12-24T08:00:00', '2026-12-24T20:00:00'] };
    responder('/api/internacoes/5/impressos/prescricao', {
      cabecalho, impressaEm: '2026-12-24T07:00:00', cuidados: 'Dieta leve', sinaisCadaHoras: 6, assinaturas: [{ nome: 'Dra. Ana', registro: 'CRM 1' }],
      medicamentos: [remedio, { ...remedio, nome: 'Dipirona', cadaHoras: 6, seNecessario: true, condicao: 'se tiver febre', horarios: [] }],
    });
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelectorAll('tbody tr').length).toBe(3);
    expect(tela.textContent).toContain('de 12 em 12 horas');
    expect(tela.textContent).toContain('se precisar: se tiver febre, no máximo de 6 em 6 horas');
    expect(tela.textContent).toContain('Dra. Ana');
    fixture.destroy();
  });

  it('a evolução espera o período antes de imprimir', () => {
    const fixture = abrirFolha('evolucao');
    responder('/api/internacoes/5/impressos/evolucao', { cabecalho, inicio: '2026-12-24', fim: '2026-12-24',
      registros: [{ tipo: 'EXAME', quando: '2026-12-24T09:00:00', autor: { nome: 'Enf. Rita', registro: null }, texto: 'Hemograma: Normal' }],
      liquidos: [{ dia: '2026-12-24', inicio: '2026-12-24T07:00:00', fim: '2026-12-25T07:00:00', entrou: 700, saiu: 900, saldo: -200 }] });
    desenhar(fixture);
    TestBed.tick();
    expect(imprimir).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Hemograma: Normal');
    expect(fixture.nativeElement.textContent).toContain('24/12 07:00 a 25/12 07:00');
    fixture.componentInstance.fim = '2020-01-01';
    expect(fixture.componentInstance.periodoValido()).toBe(false);
    fixture.destroy();
  });
});
