import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { AnexoExame, Exame } from '../../../../model/exame';
import { AnexosExameComponent } from '../anexos-exame/anexos-exame.component';
import { InformarResultadoComponent } from './informar-resultado.component';

const EXAME: Exame = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria', setor: null, leito: null, nome: 'Hemograma', motivo: null, urgente: false,
  status: 'FEITO', pedidoEm: '2026-12-24T08:00:00', pedidoPor: 'Dra. Ana', fazerAte: null, ondeFazer: null, feitoEm: null, prontoEm: null, resultado: null, resultadoPorId: null,
  resultadoPor: null, motivoEncerrado: null, anexos: 0,
};
const ANEXO: AnexoExame = {
  id: 3, nome: 'laudo.pdf', tamanho: 2_500_000, enviadoEm: '2026-12-24T09:00:00', enviadoPorId: 2, enviadoPor: 'Enf. Rita', anuladoEm: null, motivoAnulacao: null,
};

describe('InformarResultadoComponent', () => {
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

  it('com arquivo, o texto do resultado é opcional', () => {
    const fixture = criar(InformarResultadoComponent, { exame: EXAME });
    responder('/api/exames/7/anexos', [{ ...ANEXO, anuladoEm: '2026-12-24T09:05:00' }]);
    const janela = fixture.componentInstance;
    expect(janela.valido()).toBe(false);
    fixture.debugElement.query(By.directive(AnexosExameComponent)).componentInstance.carregar();
    responder('/api/exames/7/anexos', [ANEXO]);
    desenhar(fixture);
    expect(janela.valido()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('laudo.pdf');
    fixture.destroy();
  });
});
