import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../../seguranca/auth.service';
import { FichaInternacao, NovaPrescricao } from '../../../model/internacao';
import { DiaInternacaoComponent } from '../components/dia-internacao/dia-internacao.component';
import { PrescricaoDiaComponent } from '../components/prescricao-dia/prescricao-dia.component';
import { InternadoComponent } from './internado.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const daqui = (minutos: number) => new Date(Date.now() + minutos * 60_000).toISOString();
const FICHA: FichaInternacao = {
  id: 5, atendimentoId: 1, status: 'INTERNADO', setor: 'Enfermaria feminina', leito: 'Leito 2', pacienteNome: 'Maria da Silva', nascimento: '1959-01-01',
  alergias: 'dipirona', motivo: 'Pneumonia', diagnostico: 'Pneumonia', cid: null, queixa: 'Tosse', pedidaEm: daqui(-600), internadaEm: daqui(-500),
  medico: 'Dra. Ana', cuidados: 'Dieta leve', sinaisCadaHoras: 6, proximosSinaisEm: null, alerta: null, altaPrevista: null, transferenciaDestino: null,
  pedidoAmbulanciaId: null, semLimites: false,
};
const PRESCRICAO: NovaPrescricao = {
  produtoId: 3, medicamento: 'Ceftriaxona 1 g', dose: '1 g', via: 'INTRAVENOSA', cadaHoras: 12, seNecessario: false, condicao: null, primeiraEm: '2026-12-24T20:00',
};

describe('InternadoComponent', () => {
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
  const abrirFicha = (ficha = FICHA) => {
    const fixture = TestBed.createComponent(InternadoComponent);
    fixture.detectChanges();
    responder('/api/internacoes/5', ficha);
    fixture.detectChanges();
    responder('/api/internacoes/5/prescricoes', pagina([]));
    responder('/api/internacoes/5/sinais', pagina([
      { id: 1, medidoEm: daqui(-30), autorId: 2, autor: 'Enf. Rita', temperatura: 38.9, pressaoSistolica: null, pressaoDiastolica: null, batimentos: null,
        respiracao: null, saturacao: null, glicemia: null, dor: null, alterados: 'Temperatura 38,9', anotacao: null, anuladoEm: null, motivoAnulacao: null },
      { id: 2, medidoEm: daqui(-90), autorId: 3, autor: 'Enf. Bia', temperatura: 37, pressaoSistolica: null, pressaoDiastolica: null, batimentos: null,
        respiracao: null, saturacao: null, glicemia: null, dor: null, alterados: null, anotacao: null, anuladoEm: null, motivoAnulacao: null }]));
    responder('/api/internacoes/5/evolucoes', pagina([]));
    http.match((r) => r.url === '/api/medicacoes').forEach((r) => r.flush(pagina([])));
    http.match((r) => r.url === '/api/pronto-atendimento/1/historico').forEach((r) => r.flush(pagina([])));
    http.match((r) => r.url === '/api/internacoes/5/liquidos/balanco').forEach((r) => r.flush(
      { dia: '2026-12-24', inicio: '2026-12-24T07:00:00', fim: '2026-12-25T07:00:00', entrou: 0, saiu: 0, saldo: 0 }));
    http.match((r) => r.url === '/api/internacoes/5/liquidos').forEach((r) => r.flush(pagina([])));
    http.match((r) => ['/api/exames', '/api/documentos'].includes(r.url)).forEach((r) => r.flush(pagina([])));
    fixture.detectChanges();
    return fixture;
  };

  it('só quem registrou anula os sinais', () => {
    const tela: HTMLElement = abrirFicha().nativeElement;
    expect(tela.textContent).toContain('Alergias: dipirona');
    expect(tela.querySelectorAll('app-registros .btn-link').length).toBe(1);
  });

  it('repete a prescrição anterior e salva o dia sem perder o que foi conferido', () => {
    const fixture = abrirFicha();
    const c: DiaInternacaoComponent = fixture.debugElement.query(By.directive(DiaInternacaoComponent)).componentInstance;
    expect(c.valido()).toBe(false);
    const dia: PrescricaoDiaComponent = fixture.debugElement.query(By.directive(PrescricaoDiaComponent)).componentInstance;
    dia.repetir();
    responder('/api/internacoes/5/prescricoes/repeticao', [PRESCRICAO]);
    expect(c.dia().prescricoes.length).toBe(1);
    // Repetir de novo não duplica
    dia.repetir();
    responder('/api/internacoes/5/prescricoes/repeticao', [PRESCRICAO]);
    expect(c.dia().prescricoes.length).toBe(1);
    c.dia().evolucao = 'Sem febre';
    // Medicamento digitado e fora da lista segura o botão
    dia.dose = '1 ampola';
    expect(c.valido()).toBe(false);
    dia.limpar();
    expect(c.valido()).toBe(true);
    c.salvar();
    const envio = http.expectOne('/api/internacoes/5/dia');
    const { medicamento, ...enviada } = PRESCRICAO;
    expect(envio.request.body).toEqual({ evolucao: 'Sem febre', cuidados: 'Dieta leve', sinaisCadaHoras: 6, altaPrevista: null, prescricoes: [enviada] });
    envio.flush({ detail: 'Já existe dose pendente' }, { status: 400, statusText: 'x' });
    expect(c.dia().evolucao).toBe('Sem febre');
    expect(c.salvando).toBe(false);
  });

  it('a enfermagem não vê o campo de prescrever nem a alta', () => {
    perfis = ['ENFERMAGEM'];
    const tela: HTMLElement = abrirFicha().nativeElement;
    expect(tela.querySelector('app-prescricao-dia')).toBeNull();
    expect(tela.textContent).not.toContain('Dar alta ou transferir');
    expect(tela.textContent).toContain('Trocar de leito');
  });
});
