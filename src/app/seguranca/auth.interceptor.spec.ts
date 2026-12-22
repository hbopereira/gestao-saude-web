import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

const usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: ['FARMACIA'], trocarSenha: false };
const tokenResposta = (token: string) => ({ accessToken: token, expiraEm: new Date(Date.now() + 900_000).toISOString(), usuario });

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.entrar('maria', 'senha').subscribe();
    backend.expectOne('/api/auth/login').flush(tokenResposta('token-1'));
  });

  afterEach(() => backend.verify());

  it('envia o access token e não o envia no login', () => {
    http.get('/api/produtos').subscribe();
    expect(backend.expectOne('/api/produtos').request.headers.get('Authorization')).toBe('Bearer token-1');
  });

  it('renova o token uma vez quando recebe 401 e repete a requisição', () => {
    let resposta: unknown;
    http.get('/api/produtos').subscribe((r) => (resposta = r));
    http.get('/api/lotes').subscribe();

    backend.expectOne('/api/produtos').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/lotes').flush(null, { status: 401, statusText: 'Unauthorized' });
    // As duas requisições compartilham uma única renovação
    backend.expectOne('/api/auth/refresh').flush(tokenResposta('token-2'));

    const repetida = backend.expectOne('/api/produtos');
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer token-2');
    repetida.flush({ ok: true });
    backend.expectOne('/api/lotes').flush({});
    expect(resposta).toEqual({ ok: true });
  });

  it('com a API ocupada, avisa sem encerrar a sessão', () => {
    const erros: HttpErrorResponse[] = [];
    const ocupada = { status: 503, statusText: 'Service Unavailable' };
    http.get('/api/produtos').subscribe({ error: (e) => erros.push(e) });
    backend.expectOne('/api/produtos').flush(null, ocupada);
    http.get('/api/produtos').subscribe({ error: (e) => erros.push(e) });
    backend.expectOne('/api/produtos').flush({ detail: 'Outros relatórios' }, ocupada);
    // Token vencido e renovação sem resposta
    http.get('/api/produtos').subscribe({ error: (e) => erros.push(e) });
    backend.expectOne('/api/produtos').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/auth/refresh').flush(null, ocupada);
    expect(erros.map((e) => e.error.detail.substring(0, 20))).toEqual(
      ['O sistema está ocupa', 'Outros relatórios', 'O sistema está ocupa']);
    expect(auth.logado).toBe(true);

    // Sessão recusada de verdade continua voltando ao login
    vi.useFakeTimers();
    http.get('/api/produtos').subscribe({ error: (e) => erros.push(e) });
    backend.expectOne('/api/produtos').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    vi.advanceTimersByTime(1000);
    backend.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    vi.useRealTimers();
    expect(auth.logado).toBe(false);
  });

  it('traduz o 403 em mensagem para a tela', () => {
    let erro: HttpErrorResponse | undefined;
    http.post('/api/produtos', {}).subscribe({ error: (e) => (erro = e) });
    backend.expectOne('/api/produtos').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(erro?.error.detail).toBe('Você não tem permissão para esta ação.');
  });
});
