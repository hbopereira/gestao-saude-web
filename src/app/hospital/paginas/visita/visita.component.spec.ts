import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { RegistrarEntradaComponent } from './components/registrar-entrada/registrar-entrada.component';
import { InternadoVisita, Visita } from './model/visita';
import { VisitaComponent } from './visita.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const INTERNADO: InternadoVisita = {
  id: 5, pacienteNome: 'Maria', nascimento: '1950-01-01', setor: 'Enfermaria', leito: 'Leito 2', aviso: 'Só com máscara', acompanhantes: 1, visitantes: 2,
};
const JOAO: Visita = {
  id: 9, tipo: 'ACOMPANHANTE', nome: 'João', documento: '123', parentesco: 'Filho', pacienteNome: 'Maria', setor: 'Enfermaria', leito: 'Leito 2',
  entradaEm: '2026-12-24T09:00:00', saidaEm: null,
};

describe('VisitaComponent', () => {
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

  const desenhar = (fixture: ComponentFixture<unknown>) => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const criar = <T>(tipo: Type<T>, entradas: Record<string, unknown> = {}): ComponentFixture<T> => {
    const fixture = TestBed.createComponent(tipo);
    Object.entries(entradas).forEach(([nome, valor]) => fixture.componentRef.setInput(nome, valor));
    fixture.detectChanges();
    return fixture;
  };
  const responder = (url: string, corpo: object | null) => http.expectOne((r) => r.url === url).flush(corpo);

  it('recepção vê o aviso, registra a entrada e a saída', () => {
    perfis = ['RECEPCAO'];
    const fixture = criar(VisitaComponent);
    responder('/api/visitas/regras', { inicio: '14:00:00', fim: '16:00:00', visitantes: 2 });
    responder('/api/visitas/presentes', pagina([JOAO]));
    responder('/api/visitas/internados', pagina([INTERNADO]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('das 14:00 às 16:00');
    expect(tela.textContent).toContain('Só com máscara');
    expect(tela.textContent).toContain('1 acompanhante, 2 visitas');
    expect(tela.textContent).toContain('Tem direito a acompanhante');
    expect(tela.textContent).toContain('No hospital agora (1)');
    expect(tela.querySelector('[aria-label^="Aviso para a recepção"]')).toBeNull();

    tela.querySelector<HTMLButtonElement>('[aria-label^="Registrar entrada"]')!.click();
    desenhar(fixture);
    const janela: RegistrarEntradaComponent = fixture.debugElement.query(By.directive(RegistrarEntradaComponent)).componentInstance;
    expect(tela.textContent).toContain('O limite é 2');
    expect(janela.valido()).toBe(false);
    janela.nome = ' Ana ';
    janela.documento = '111';
    janela.salvar();
    const envio = http.expectOne('/api/visitas');
    expect(envio.request.body).toEqual({ internacaoId: 5, tipo: 'VISITA', nome: 'Ana', documento: '111', parentesco: null });
    envio.flush(null);
    responder('/api/visitas/presentes', pagina([JOAO]));
    responder('/api/visitas/internados', pagina([INTERNADO]));

    fixture.componentInstance.mudarAba('presentes');
    responder('/api/visitas/presentes', pagina([JOAO]));
    desenhar(fixture);
    tela.querySelector<HTMLButtonElement>('[aria-label="Registrar a saída de João"]')!.click();
    responder('/api/visitas/9/saida', null);
    responder('/api/visitas/presentes', pagina([]));
    desenhar(fixture);
    expect(tela.textContent).toContain('Ninguém com os pacientes agora');
    fixture.destroy();
  });
});
