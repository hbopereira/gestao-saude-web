import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../../seguranca/auth.service';
import { FichaInternacao } from '../../../../model/internacao';
import { SaidaInternacaoComponent } from './saida-internacao.component';

const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();
const FICHA: FichaInternacao = {
  id: 5, atendimentoId: 1, status: 'INTERNADO', setor: 'Enfermaria feminina', leito: 'Leito 2', pacienteNome: 'Maria da Silva', nascimento: '1959-01-01',
  alergias: 'dipirona', motivo: 'Pneumonia', diagnostico: 'Pneumonia', cid: null, queixa: 'Tosse', pedidaEm: daqui(-600), internadaEm: daqui(-500),
  medico: 'Dra. Ana', cuidados: 'Dieta leve', sinaisCadaHoras: 6, proximosSinaisEm: null, alerta: null, altaPrevista: null, transferenciaDestino: null,
  pedidoAmbulanciaId: null, semLimites: false,
};

describe('SaidaInternacaoComponent', () => {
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

  it('dá a saída só com o que ela exige', () => {
    const fixture = TestBed.createComponent(SaidaInternacaoComponent);
    fixture.componentRef.setInput('ficha', FICHA);
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.saida.conduta = 'ALTA';
    c.saida.avaliacao = 'Melhorou';
    expect(c.falta()).toContain('precisa voltar');
    c.saida.alta.volta = 'NAO';
    expect(c.valido()).toBe(true);
    c.saida.conduta = 'EVASAO';
    c.saida.diagnostico = null;
    expect(c.valido()).toBe(true);
    c.saida.conduta = 'OBITO';
    expect(c.falta()).toContain('diagnóstico');
    c.saida.diagnostico = 'Pneumonia';
    expect(c.falta()).toContain('hora do óbito');
    c.saida.obito.em = '2026-12-24T08:00';
    c.confirmar();
    const envio = http.expectOne('/api/internacoes/5/saida');
    expect(envio.request.body).toMatchObject({ conduta: 'OBITO', obitoEm: '2026-12-24T08:00', declaracaoObito: null, avaliacao: 'Melhorou', receita: null, retorno: null, transferencia: null, medicacoes: null });
    envio.flush(null);
  });
});
