import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { LeitosComponent } from './leitos.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();
const LEITO = {
  id: 1, setor: 'Enfermaria feminina', nome: 'Leito 1', limpeza: false, internacaoId: null, pacienteNome: null, nascimento: null, internadaEm: null,
  medico: null, alerta: null, altaPrevista: null,
};

describe('LeitosComponent', () => {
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

  it('interna no leito livre e libera o que estava em limpeza', () => {
    const fixture = TestBed.createComponent(LeitosComponent);
    const mapa = [LEITO, { ...LEITO, id: 2, nome: 'Leito 2', limpeza: true }, {
      ...LEITO, id: 3, nome: 'Leito 3', internacaoId: 8, pacienteNome: 'Rosa', nascimento: '1970-01-01', internadaEm: daqui(-60), medico: 'Dr. João', alerta: 'Temperatura 38,9',
    }];
    fixture.detectChanges();
    responder('/api/internacoes/aguardando-leito', pagina([
      { id: 5, pacienteNome: 'Maria', nascimento: '1959-01-01', motivo: 'Pneumonia', pedidaEm: daqui(-10), medico: 'Dra. Ana' }]));
    responder('/api/leitos/mapa', mapa);
    fixture.detectChanges();
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('1 ocupados, 1 livres, 1 em limpeza');
    expect(tela.textContent).toContain('Temperatura 38,9');

    tela.querySelector<HTMLButtonElement>('[aria-label="Escolher leito para Maria"]')!.click();
    fixture.detectChanges();
    responder('/api/leitos/mapa', mapa);
    const janela = fixture.debugElement.query(By.css('app-escolher-leito')).componentInstance;
    expect(janela.livres.map((l: { id: number }) => l.id)).toEqual([1]);
    janela.leitoId = 1;
    janela.confirmar();
    const envio = http.expectOne('/api/internacoes/5/leito');
    expect(envio.request.body).toEqual({ leitoId: 1 });
    envio.flush(null);
    responder('/api/internacoes/aguardando-leito', pagina([]));
    responder('/api/leitos/mapa', mapa);
    fixture.detectChanges();

    tela.querySelector<HTMLButtonElement>('.btn-outline-success')!.click();
    http.expectOne('/api/leitos/2/liberacao').flush(null);
    responder('/api/internacoes/aguardando-leito', pagina([]));
    responder('/api/leitos/mapa', mapa);
  });
});
