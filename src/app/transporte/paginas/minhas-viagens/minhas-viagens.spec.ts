import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { AuthService } from '../../../seguranca/auth.service';
import { ToastService } from '../../../templates/toast/toast.service';
import { hoje } from '../../../util/validacoes';
import { KmViagem } from '../../model/minhas-viagens';
import { AbastecerComponent } from './components/abastecer/abastecer.component';
import { MinhasViagensComponent } from './minhas-viagens.component';

const CHAVE = 'gestao-saude.registros-motorista';

describe('MinhasViagensComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<MinhasViagensComponent>;
  const viagem = (id: number, dados: object = {}) => ({
    id, destino: 'Destino ' + id, saidaPrevista: hoje() + 'T05:00:00', retornoPrevisto: hoje() + 'T13:00:00', status: 'AGENDADA',
    veiculo: 'Ducato', placa: 'TST1A05', passageiros: 2, observacao: null, saidaEm: null, chegouDestinoEm: null, retornoEm: null, kmSaida: null, kmRetorno: null, ocorrencia: null, abastecimentos: [],
    pessoas: [{ nome: 'Paciente Teste', localPartida: 'Rua de Teste, 10', destino: 'HU', acompanhante: true }], ...dados,
  });
  const responder = (...viagens: object[]) => http.expectOne((r) => r.url === '/api/minhas-viagens')
    .flush({ content: viagens, page: { size: 10, number: 0, totalElements: viagens.length, totalPages: 1 } });
  const tela = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const botao = (texto: string) => [...tela().querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;
  const digitar = (km: Partial<KmViagem>) => {
    tela();
    Object.assign(fixture.componentInstance.km, km);
  };
  const abrir = () => {
    fixture = TestBed.createComponent(MinhasViagensComponent);
    fixture.detectChanges();
  };

  // O celular responde na hora; cada teste escolhe o quê
  let celular: (achou: PositionCallback, falhou: PositionErrorCallback) => void;
  const lugar = (latitude: number, speed: number | null = 20) => (achou: PositionCallback) =>
    achou({ coords: { latitude, longitude: -51.9, accuracy: 8, speed } } as GeolocationPosition);
  const POSICOES = '/api/minhas-viagens/1/posicoes';
  const emAndamento = () => viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00' });

  beforeEach(() => {
    localStorage.clear();
    celular = () => {};
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true, value: { getCurrentPosition: vi.fn((a: PositionCallback, f: PositionErrorCallback) => celular(a, f)) },
    });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).usuario = { id: 7, nome: 'João', login: 'joao', perfis: ['MOTORISTA'], trocarSenha: false };
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    http.verify();
    Reflect.deleteProperty(navigator, 'geolocation');
    localStorage.clear();
  });

  it('pede confirmação e muda o botão conforme a viagem anda', () => {
    abrir();
    responder(viagem(1));
    expect(tela().textContent).toContain('Rua de Teste, 10');
    botao('Registrar saída').click();
    expect(tela().textContent).toContain('Você está saindo agora, às');
    botao('Ainda não').click();
    http.expectNone('/api/minhas-viagens/1/saida');

    botao('Registrar saída').click();
    digitar({ kmSaida: 1000 });
    botao('Sim, confirmar').click();
    // Já aparece antes da resposta
    expect(botao('Cheguei ao destino')).toBeTruthy();
    const envio = http.expectOne('/api/minhas-viagens/1/saida');
    expect(envio.request.body).toEqual({ haSegundos: 0, kmSaida: 1000, kmRetorno: null });
    envio.flush(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00' }));
    expect(tela().textContent).toContain('05:04');
    expect(localStorage.getItem(CHAVE)).toBe('[]');
  });

  it('só registra a volta com o km final e deixa corrigir o inicial', () => {
    abrir();
    responder(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00', chegouDestinoEm: hoje() + 'T08:42:00', kmSaida: 100000 }));
    botao('Voltei').click();
    expect(fixture.componentInstance.km.kmSaida).toBe(100000);
    expect(botao('Sim, confirmar').disabled).toBe(true);
    digitar({ kmRetorno: 1250 });
    expect(tela().textContent).toContain('O km final é menor que o inicial');
    expect(botao('Sim, confirmar').disabled).toBe(true);
    digitar({ kmSaida: 1000 });
    expect(tela().textContent).toContain('250 km rodados');
    fixture.componentInstance.ocorrencia = ' Pneu furado ';
    botao('Sim, confirmar').click();
    const envio = http.expectOne('/api/minhas-viagens/1/volta');
    expect(envio.request.body).toEqual({ haSegundos: 0, kmSaida: 1000, kmRetorno: 1250, ocorrencia: 'Pneu furado' });
    envio.flush(viagem(1, { status: 'CONCLUIDA', saidaEm: hoje() + 'T05:04:00', retornoEm: hoje() + 'T13:00:00', kmSaida: 1000, kmRetorno: 1250 }));
    expect(tela().textContent).toContain('Viagem concluída');
  });

  it('registra o abastecimento e, sem internet, repete com a mesma chave', () => {
    abrir();
    responder(viagem(1));
    expect(botao('Registrar abastecimento')).toBeUndefined();
    fixture.destroy();
    abrir();
    responder(emAndamento());
    botao('Registrar abastecimento').click();
    tela();
    const form = fixture.debugElement.query(By.directive(AbastecerComponent)).componentInstance as AbastecerComponent;
    form.registrar();
    Object.assign(form.dados, { km: 1100, litros: 40.555, valor: 243 });
    form.registrar();
    const envio = http.expectOne('/api/minhas-viagens/1/abastecimento');
    expect(envio.request.body).toMatchObject({ haSegundos: 0, km: 1100, litros: 40.56, valor: 243 });
    envio.error(new ProgressEvent('error'));
    expect(tela().textContent).toContain('Ainda não foi enviado');
    expect(tela().querySelectorAll('.bi-fuel-pump')).toHaveLength(2);
    window.dispatchEvent(new Event('online'));
    const outra = http.expectOne('/api/minhas-viagens/1/abastecimento');
    expect(outra.request.body.chave).toBe(envio.request.body.chave);
    // Recusado: só ele sai da fila
    http.match((r) => r.url === '/api/minhas-viagens');
    outra.flush({ detail: 'Não pode' }, { status: 400, statusText: 'x' });
    responder(emAndamento());
    expect(localStorage.getItem(CHAVE)).toBe('[]');
    expect(tela().querySelectorAll('.bi-fuel-pump')).toHaveLength(1);
  });

  it('sem internet guarda os toques e envia depois, na ordem e com o tempo que passou', () => {
    abrir();
    responder(viagem(1));
    botao('Registrar saída').click();
    digitar({ kmSaida: 1000 });
    botao('Sim, confirmar').click();
    http.expectOne('/api/minhas-viagens/1/saida').error(new ProgressEvent('error'));
    expect(tela().textContent).toContain('Ainda não foi enviado');
    botao('Cheguei ao destino').click();
    botao('Sim, confirmar').click();
    http.expectOne('/api/minhas-viagens/1/saida').error(new ProgressEvent('error'));

    // Reabriu a tela dez minutos depois: a lista da API ainda não sabe
    localStorage.setItem(CHAVE, JSON.stringify(JSON.parse(localStorage.getItem(CHAVE)!).map((r: { em: number }) => ({ ...r, em: r.em - 600_000 }))));
    fixture.destroy();
    abrir();
    const saida = http.expectOne('/api/minhas-viagens/1/saida');
    expect(saida.request.body.haSegundos).toBeGreaterThanOrEqual(600);
    responder(viagem(1));
    expect(botao('Voltei')).toBeTruthy();
    saida.flush(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00' }));
    http.expectOne('/api/minhas-viagens/1/destino')
      .flush(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00', chegouDestinoEm: hoje() + 'T08:42:00' }));
    expect(tela().textContent).toContain('08:42');
    expect(tela().textContent).not.toContain('Ainda não foi enviado');
  });

  it('mostra o motivo quando a API recusa e volta ao que está gravado', () => {
    abrir();
    responder(viagem(1));
    botao('Registrar saída').click();
    digitar({ kmSaida: 1000 });
    botao('Sim, confirmar').click();
    http.expectOne('/api/minhas-viagens/1/saida').flush({ detail: 'A CNH venceu' }, { status: 400, statusText: 'Bad Request' });
    responder(viagem(1));
    expect(botao('Registrar saída')).toBeTruthy();
    expect(TestBed.inject(ToastService).mensagens().at(-1)?.texto).toBe('A CNH venceu');
    expect(localStorage.getItem(CHAVE)).toBe('[]');
  });

  it('não envia o que outro motorista deixou guardado no mesmo celular', () => {
    localStorage.setItem(CHAVE, JSON.stringify([{ usuarioId: 99, viagemId: 5, etapa: 'saida', em: Date.now() }]));
    abrir();
    responder();
    http.expectNone('/api/minhas-viagens/5/saida');
    expect(tela().textContent).toContain('Você não tem viagem marcada');
  });

  it('só libera a saída no dia da viagem e uma de cada vez', () => {
    abrir();
    responder(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00' }), viagem(2), viagem(3, { saidaPrevista: '2999-01-02T06:00:00' }));
    const cabecalhos = () => [...tela().querySelectorAll<HTMLButtonElement>('.cabecalho')];
    cabecalhos()[1].click();
    expect(botao('Registrar saída').disabled).toBe(true);
    expect(tela().textContent).toContain('Termine antes a viagem em andamento');
    cabecalhos()[2].click();
    expect(tela().textContent).toContain('A saída é liberada em 02/01/2999');
  });

  it('envia a localização durante a viagem e para na volta', () => {
    vi.useFakeTimers();
    celular = lugar(-24.1);
    abrir();
    responder(viagem(1));
    expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();

    botao('Registrar saída').click();
    expect(tela().textContent).toContain('só até você registrar a volta');
    digitar({ kmSaida: 1000 });
    botao('Sim, confirmar').click();
    // Espera a saída ser gravada, senão a API descartaria
    http.expectNone(POSICOES);
    http.expectOne('/api/minhas-viagens/1/saida').flush(emAndamento());
    const envio = http.expectOne(POSICOES);
    expect(envio.request.body).toEqual({ posicoes: [{ latitude: -24.1, longitude: -51.9, precisao: 8, velocidade: 72, haSegundos: 0 }] });
    envio.flush(null);
    expect(tela().textContent).toContain('Localização ligada');

    // Sem internet guarda e depois envia tudo junto
    vi.advanceTimersByTime(30_000);
    http.expectOne(POSICOES).error(new ProgressEvent('error'));
    expect(tela().textContent).toContain('a localização está guardada');
    celular = lugar(-24.2, null);
    vi.advanceTimersByTime(30_000);
    http.match((r) => r.url === '/api/minhas-viagens').forEach((r) => r.cancelled || r.flush({ content: [emAndamento()], page: { size: 10, number: 0, totalElements: 1, totalPages: 1 } }));
    let pedidos = http.match(POSICOES);
    while (pedidos.length) {
      pedidos.forEach((p) => p.error(new ProgressEvent('error')));
      pedidos = http.match(POSICOES);
    }
    window.dispatchEvent(new Event('online'));
    responder(emAndamento());
    const atrasadas = http.expectOne(POSICOES);
    expect(atrasadas.request.body.posicoes.map((p: { latitude: number }) => p.latitude)).toEqual([-24.1, -24.2]);
    expect(atrasadas.request.body.posicoes[0].haSegundos).toBe(30);
    expect(atrasadas.request.body.posicoes[1].velocidade).toBeNull();
    atrasadas.flush(null);
    expect(localStorage.getItem('gestao-saude.posicoes-motorista')).toBe('[]');

    botao('Cheguei ao destino').click();
    botao('Sim, confirmar').click();
    http.expectOne('/api/minhas-viagens/1/destino').flush({ ...emAndamento(), chegouDestinoEm: hoje() + 'T08:00:00' });
    botao('Voltei').click();
    digitar({ kmSaida: 1000, kmRetorno: 1250 });
    botao('Sim, confirmar').click();
    http.expectOne('/api/minhas-viagens/1/volta').flush({ ...emAndamento(), status: 'CONCLUIDA', retornoEm: hoje() + 'T12:00:00' });
    const chamadas = vi.mocked(navigator.geolocation.getCurrentPosition).mock.calls.length;
    vi.advanceTimersByTime(45_000);
    expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(chamadas);
    http.match(() => true);
  });

  it('explica quando a localização está bloqueada e tenta de novo', () => {
    celular = (_, falhou) => falhou({ code: 1 } as GeolocationPositionError);
    abrir();
    responder(emAndamento());
    expect(tela().textContent).toContain('A localização está bloqueada');
    celular = lugar(-24.1);
    botao('tente de novo').click();
    http.expectOne(POSICOES).flush({ detail: 'Não está mais com você' }, { status: 404, statusText: 'Not Found' });
    expect(tela().textContent).toContain('Localização ligada');
    // Recusada de vez: não fica repetindo
    expect(localStorage.getItem('gestao-saude.posicoes-motorista')).toBe('[]');
  });
});
