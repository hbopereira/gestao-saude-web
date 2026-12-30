import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { FichaDigitada } from '../../../model/atendimento';
import { FichasDigitadasComponent } from './fichas-digitadas.component';

describe('FichasDigitadasComponent', () => {
  const ROTA = '/api/pronto-atendimento/fichas-digitadas';
  const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
  const ficha = (dados: Partial<FichaDigitada> = {}): FichaDigitada => ({
    id: 7, status: 'FINALIZADO', conduta: 'ALTA', destino: null, chegadaEm: '2026-12-08T09:00:00', encerradoEm: '2026-12-08T11:00:00', queixa: 'Tosse',
    pacienteNome: 'Maria da Silva', medico: 'Dra. Ana', digitadoPor: 'Enf. Rui', digitadoEm: '2026-12-08T14:30:00', comReceita: false, internacaoId: null, ...dados,
  });

  let http: HttpTestingController;
  let fixture: ComponentFixture<FichasDigitadasComponent>;
  let tela: HTMLElement;

  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { usuario: { id: 2 }, temPerfil: () => false } }],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FichasDigitadasComponent);
    tela = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };

  it('só busca depois de escolher um filtro, e volta a ficar vazia sem nenhum', () => {
    const c = fixture.componentInstance;
    http.expectNone((r) => r.url === ROTA);
    expect(tela.textContent).toContain('Escolha o paciente, o médico ou o período');
    expect(tela.querySelector('table')).toBeNull();

    c.inicio = '2026-12-01';
    c.pesquisar();
    const primeiro = http.expectOne((r) => r.url === ROTA);
    expect(primeiro.request.params.keys().sort()).toEqual(['inicio', 'page', 'size']);
    expect(primeiro.request.params.get('size')).toBe('10');
    primeiro.flush(pagina([ficha()]));
    desenhar();
    expect(tela.querySelector('table')).not.toBeNull();
    c.inicio = '';
    c.pesquisar();
    desenhar();
    expect(tela.querySelector('table')).toBeNull();

    c.inicio = '2026-12-01';
    c.medicoId = 5;
    c.pacienteId = 9;
    c.pesquisar();
    const filtrado = http.expectOne((r) => r.url === ROTA);
    expect(filtrado.request.params.get('medicoId')).toBe('5');
    expect(filtrado.request.params.get('pacienteId')).toBe('9');
    filtrado.flush(pagina([]));
    c.medicoId = c.pacienteId = null;
    c.fim = '2020-01-01';
    c.pesquisar();
    desenhar();
    expect(tela.textContent).toContain('A data inicial está depois da final');
  });

  it('mostra quem digitou e quando, também de quem ficou internado, e abre a ficha', () => {
    fixture.componentInstance.medicoId = 5;
    fixture.componentInstance.pesquisar();
    http.expectOne((r) => r.url === ROTA).flush(pagina([
      ficha(), ficha({ id: 8, status: 'INTERNADO', conduta: 'INTERNACAO', encerradoEm: null, digitadoEm: null })]));
    desenhar();
    const linhas = [...tela.querySelectorAll('tbody tr')].map((l) => l.textContent!);
    expect(linhas[0]).toContain('Enf. Rui');
    expect(linhas[0]).toContain('08/12/2026 14:30');
    expect(linhas[0]).toContain('Alta');
    expect(linhas[1]).toContain('Internado');

    tela.querySelector<HTMLButtonElement>('[aria-label="Abrir a ficha de Maria da Silva"]')!.click();
    desenhar();
    http.expectOne('/api/pronto-atendimento/7/ficha').flush({
      id: 7, senha: 'A001', status: 'FINALIZADO', chegadaEm: '2026-12-08T09:00:00', queixa: 'Tosse', risco: 'AMARELO', pressaoSistolica: 120,
      pressaoDiastolica: 80, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null, peso: null, acidenteTrabalho: null,
      paciente: { nome: 'Maria da Silva', dataNascimento: '1980-01-01', alergias: null }, avaliacao: null, diagnostico: 'Pneumonia', cid: null,
      orientacoes: null, conduta: 'ALTA', transferenciaDestino: null, pedidoAmbulanciaId: null,
    });
    desenhar();
    http.match((r) => r.url === '/api/exames' || r.url === '/api/medicacoes').forEach((r) => r.flush(pagina([])));
    expect(tela.textContent).toContain('Pneumonia');
    expect(tela.textContent).toContain('no papel, digitado por Enf. Rui');

    // Ao voltar, a lista continua
    [...tela.querySelectorAll('button')].find((b) => b.textContent!.includes('Fichas digitadas'))!.click();
    desenhar();
    expect(tela.querySelector('app-atendimento-anterior')).toBeNull();
    expect(tela.querySelectorAll('tbody tr').length).toBe(2);
  });
});
