import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { NovaPrescricao } from '../../../model/internacao';
import { EnfermagemComponent } from './enfermagem.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();
const PRESCRICAO: NovaPrescricao = {
  produtoId: 3, medicamento: 'Ceftriaxona 1 g', dose: '1 g', via: 'INTRAVENOSA', cadaHoras: 12, seNecessario: false, condicao: null, primeiraEm: '2026-12-24T20:00',
};

describe('EnfermagemComponent', () => {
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

  it('a enfermagem aplica no horário e a dose se precisar sai da prescrição', () => {
    const fixture = TestBed.createComponent(EnfermagemComponent);
    fixture.detectChanges();
    const tarefa = { tipo: 'MEDICACAO', id: 7, internacao: 5, paciente: 'Maria', alergias: 'dipirona', setor: 'Enfermaria', leito: 'Leito 2',
      quando: daqui(-30), medicamento: 'Ceftriaxona', dose: '1 g', via: 'INTRAVENOSA' };
    responder('/api/internacoes/tarefas', pagina([tarefa, { ...tarefa, id: 8, quando: daqui(300) },
      { ...tarefa, tipo: 'SINAIS', id: 5, medicamento: null, dose: null, via: null }]));
    responder('/api/internacoes/prescricoes/se-necessario', pagina([
      { ...PRESCRICAO, id: 9, internacaoId: 5, pacienteNome: 'Maria', alergias: null, leito: 'Leito 2', seNecessario: true, condicao: 'se tiver dor', primeiraEm: null }]));
    fixture.detectChanges();
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.querySelectorAll('tbody .btn-primary').length).toBe(1);
    expect(tela.textContent).toContain('Libera uma hora antes');
    expect(tela.textContent).toContain('Atrasado 30 min');

    tela.querySelector<HTMLButtonElement>('ul .btn-outline-primary')!.click();
    fixture.detectChanges();
    http.expectOne('/api/internacoes/prescricoes/9/locais').flush([{ id: 1, nome: 'Hospital', saldo: 2, aplica: true, padrao: true }]);
    responder('/api/internacoes/prescricoes/9/lotes', pagina([{ id: 3, numero: 'A', validade: '2027-01-01', quantidade: 2 }]));
    const janela = fixture.debugElement.query(By.css('app-aplicar-medicacao')).componentInstance;
    janela.escolha().quantidade = 1;
    janela.confirmar();
    http.expectOne('/api/internacoes/prescricoes/9/aplicacao').flush(null);
    responder('/api/internacoes/tarefas', pagina([]));
    responder('/api/internacoes/prescricoes/se-necessario', pagina([]));
  });
});
