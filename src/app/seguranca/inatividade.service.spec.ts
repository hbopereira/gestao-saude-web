import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from './auth.service';
import { InatividadeService, LIMITE_INATIVIDADE } from './inatividade.service';

const MINUTO = 60_000;

describe('InatividadeService', () => {
  let inatividade: InatividadeService;
  let auth: AuthService;
  let backend: HttpTestingController;
  const agora = Date.now();

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    inatividade = TestBed.inject(InatividadeService);
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
    auth.usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: ['FARMACIA'], trocarSenha: false };
    localStorage.setItem('gestao-saude.ultima-atividade', String(agora));
  });

  afterEach(() => {
    inatividade.parar();
    localStorage.clear();
  });

  it('avisa no último minuto e encerra a sessão aos 30 minutos sem uso', () => {
    vi.spyOn(auth, 'tokenExpiraEm', 'get').mockReturnValue(agora + 60 * MINUTO);

    inatividade.verificar(agora + 28 * MINUTO);
    expect(inatividade.aviso).toBe(false);

    inatividade.verificar(agora + 29 * MINUTO + 30_000);
    expect(inatividade.aviso).toBe(true);
    expect(inatividade.segundosRestantes).toBe(30);

    inatividade.verificar(agora + LIMITE_INATIVIDADE);
    expect(auth.logado).toBe(false);
    backend.expectOne('/api/auth/logout').flush(null);
  });

  it('renova o token perto do vencimento só se houve uso depois dele', () => {
    vi.spyOn(auth, 'tokenExpiraEm', 'get').mockReturnValue(agora + 30_000);
    vi.spyOn(auth, 'tokenRecebidoEm', 'get').mockReturnValue(agora + 1000);
    inatividade.verificar(agora);
    backend.expectNone('/api/auth/refresh');

    localStorage.setItem('gestao-saude.ultima-atividade', String(agora + 5000));
    inatividade.verificar(agora + 5000);
    backend.expectOne('/api/auth/refresh');
  });
});
