import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { FichaInternacao, NovaPrescricao } from '../../model/internacao';
import { diaInternacao, podeAplicar, prazoTarefa, textoPrescricao } from '../../util/internacao';
import { LimitesSinaisComponent } from '../configuracao-hospital/components/limites-sinais/limites-sinais.component';
import { DiaInternacaoComponent } from './components/dia-internacao/dia-internacao.component';
import { MedirSinaisComponent } from './components/medir-sinais/medir-sinais.component';
import { PrescricaoDiaComponent } from './components/prescricao-dia/prescricao-dia.component';
import { SaidaInternacaoComponent } from './components/saida-internacao/saida-internacao.component';
import { EnfermagemComponent } from './enfermagem/enfermagem.component';
import { InternadoComponent } from './internado/internado.component';
import { LeitosComponent } from './leitos/leitos.component';
import { PlantaoComponent } from './plantao/plantao.component';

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
const LEITO = {
  id: 1, setor: 'Enfermaria feminina', nome: 'Leito 1', limpeza: false, internacaoId: null, pacienteNome: null, nascimento: null, internadaEm: null,
  medico: null, alerta: null, altaPrevista: null,
};

describe('Internação', () => {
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

  it('mostra o prazo de cada tarefa e só libera a dose uma hora antes', () => {
    const agora = new Date(2026, 11, 24, 12, 0);
    expect(prazoTarefa('2026-12-24T11:30:00', agora).texto).toBe('Atrasado 30 min');
    expect(prazoTarefa('2026-12-24T11:55:00', agora).texto).toBe('Agora');
    expect(prazoTarefa('2026-12-24T12:45:00', agora).texto).toBe('Em 45 min');
    expect(podeAplicar('2026-12-24T13:00:00', agora)).toBe(true);
    expect(podeAplicar('2026-12-24T13:01:00', agora)).toBe(false);
    expect(diaInternacao('2026-12-23T23:50:00', agora)).toBe('2º dia');
  });

  it('escreve a prescrição por extenso', () => {
    expect(textoPrescricao(PRESCRICAO)).toContain('de 12 em 12 horas, a partir de');
    expect(textoPrescricao({ ...PRESCRICAO, cadaHoras: null })).toContain('dose única');
    expect(textoPrescricao({ ...PRESCRICAO, seNecessario: true, condicao: 'se tiver febre', cadaHoras: 6, primeiraEm: null }))
      .toContain('se tiver febre, no máximo de 6 em 6 horas');
  });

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
    responder('/api/internacoes/prescricoes/9/lotes', pagina([{ id: 3, numero: 'A', validade: '2027-01-01', quantidade: 2 }]));
    const janela = fixture.debugElement.query(By.css('app-aplicar-medicacao')).componentInstance;
    janela.quantidade = 1;
    janela.confirmar();
    http.expectOne('/api/internacoes/prescricoes/9/aplicacao').flush(null);
    responder('/api/internacoes/tarefas', pagina([]));
    responder('/api/internacoes/prescricoes/se-necessario', pagina([]));
  });

  it('aceita só uma anotação ou só um sinal', () => {
    const fixture = TestBed.createComponent(MedirSinaisComponent);
    fixture.componentRef.setInput('internacaoId', 5);
    fixture.componentRef.setInput('paciente', 'Maria');
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.dados.anotacao = 'Dormiu bem';
    expect(c.valido()).toBe(true);
    c.dados.anotacao = null;
    c.dados.temperatura = 38.9;
    c.salvar();
    http.expectOne('/api/internacoes/5/sinais').flush({ alterados: 'Temperatura 38,9' });
  });

  it('quem passou o plantão não recebe o próprio', () => {
    const plantao = { id: 4, inicio: '2026-12-24T07:00:00', fim: '2026-12-24T19:00:00', recado: 'Olhar o leito 2', passadoEm: daqui(-5), passadoPorId: 2,
      passadoPor: 'Enf. Rita', recebidoEm: null, recebidoPor: null };
    const fixture = TestBed.createComponent(PlantaoComponent);
    fixture.detectChanges();
    responder('/api/plantoes/atual', { plantao, pacientes: [
      { leito: 'Leito 2', paciente: 'Maria', diagnostico: 'Pneumonia', alergias: null, situacao: 'ATENCAO', acontecimentos: 'Febre\nDipirona', fazer: null }] });
    responder('/api/plantoes', pagina([plantao]));
    fixture.detectChanges();
    const c = fixture.componentInstance;
    expect(c.podeReceber()).toBe(false);
    expect(c.podePassar()).toBe(true);
    expect(c.recado).toBe('Olhar o leito 2');
    c.resumo!.plantao.passadoPorId = 9;
    expect(c.podeReceber()).toBe(true);
  });

  it('grava só os limites que mudaram', () => {
    const fixture = TestBed.createComponent(LimitesSinaisComponent);
    fixture.detectChanges();
    const limite = { id: 1, faixa: 'ADULTO', sinal: 'TEMPERATURA', minimo: 35, maximo: 38 };
    responder('/api/limites-sinais', [limite, { ...limite, id: 2, faixa: 'CRIANCA', minimo: null, maximo: null }]);
    const c = fixture.componentInstance;
    expect(c.valido()).toBe(false);
    c.faixas[1].limites[0].maximo = 37.8;
    c.salvar();
    const envio = http.expectOne('/api/limites-sinais/2');
    expect(envio.request.body).toEqual({ minimo: null, maximo: 37.8 });
    envio.flush({ ...limite, id: 2, minimo: null, maximo: 37.8 });
    expect(c.valido()).toBe(false);
  });
});
