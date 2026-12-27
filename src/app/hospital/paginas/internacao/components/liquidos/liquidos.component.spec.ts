import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { LiquidosComponent } from './liquidos.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const BALANCO = { dia: '2026-12-24', inicio: '2026-12-24T07:00:00', fim: '2026-12-25T07:00:00', entrou: 700, saiu: 900, saldo: -200 };
const LIQUIDO = { id: 4, tipo: 'URINA', quantidade: 900, medidoEm: '2026-12-24T10:00:00', observacao: null, autorId: 2, autor: 'Enf. Rita', anuladoEm: null, motivoAnulacao: null };

describe('LiquidosComponent', () => {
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

  it('mostra o saldo do dia, volta um dia e anula', () => {
    const fixture = criar(LiquidosComponent, { internacaoId: 5, paciente: 'Leito 2, Maria' });
    responder('/api/internacoes/5/liquidos/balanco', BALANCO);
    responder('/api/internacoes/5/liquidos', pagina([LIQUIDO]));
    desenhar(fixture);
    const tela: HTMLElement = fixture.nativeElement;
    expect(tela.textContent).toContain('-200 ml');
    expect(tela.textContent).toContain('Saiu 900 ml, urina');
    expect(tela.querySelector<HTMLButtonElement>('[aria-label="Próximo dia"]')!.disabled).toBe(true);

    tela.querySelector<HTMLButtonElement>('[aria-label="Dia anterior"]')!.click();
    const anterior = http.expectOne((r) => r.url === '/api/internacoes/5/liquidos/balanco');
    expect(anterior.request.params.get('dia')).toBe('2026-12-23');
    anterior.flush({ ...BALANCO, dia: '2026-12-23' });
    const lista = http.expectOne((r) => r.url === '/api/internacoes/5/liquidos');
    expect(lista.request.params.get('dia')).toBe('2026-12-23');
    lista.flush(pagina([LIQUIDO]));
    desenhar(fixture);
    expect(tela.querySelector<HTMLButtonElement>('[aria-label="Próximo dia"]')!.disabled).toBe(false);

    tela.querySelector<HTMLButtonElement>('[aria-label^="Anular 900"]')!.click();
    fixture.componentInstance.anular('Engano');
    responder('/api/internacoes/liquidos/4/anulacao', null);
    responder('/api/internacoes/5/liquidos/balanco', { ...BALANCO, dia: '2026-12-23' });
    responder('/api/internacoes/5/liquidos', pagina([]));
    fixture.destroy();
  });
});
