import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { ToastService } from '../../../templates/toast/toast.service';
import { hoje } from '../../../util/validacoes';
import { MinhasViagensComponent } from './minhas-viagens.component';

const CHAVE = 'gestao-saude.registros-motorista';

describe('MinhasViagensComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<MinhasViagensComponent>;
  const viagem = (id: number, dados: object = {}) => ({
    id, destino: 'Destino ' + id, saidaPrevista: hoje() + 'T05:00:00', retornoPrevisto: hoje() + 'T13:00:00', status: 'AGENDADA',
    veiculo: 'Ducato', placa: 'TST1A05', passageiros: 2, observacao: null, saidaEm: null, chegouDestinoEm: null, retornoEm: null,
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
  const abrir = () => {
    fixture = TestBed.createComponent(MinhasViagensComponent);
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).usuario = { id: 7, nome: 'João', login: 'joao', perfis: ['MOTORISTA'], trocarSenha: false };
  });

  afterEach(() => {
    http.verify();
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
    botao('Sim, confirmar').click();
    // Já aparece antes da resposta
    expect(botao('Cheguei ao destino')).toBeTruthy();
    const envio = http.expectOne('/api/minhas-viagens/1/saida');
    expect(envio.request.body).toEqual({ haSegundos: 0 });
    envio.flush(viagem(1, { status: 'EM_ANDAMENTO', saidaEm: hoje() + 'T05:04:00' }));
    expect(tela().textContent).toContain('05:04');
    expect(localStorage.getItem(CHAVE)).toBe('[]');
  });

  it('sem internet guarda os toques e envia depois, na ordem e com o tempo que passou', () => {
    abrir();
    responder(viagem(1));
    botao('Registrar saída').click();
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
});
