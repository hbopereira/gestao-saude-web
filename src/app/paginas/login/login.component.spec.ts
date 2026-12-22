import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { authInterceptor } from '../../seguranca/auth.interceptor';
import { AuthService } from '../../seguranca/auth.service';
import { LoginComponent } from './login.component';

const RESPOSTA = {
  accessToken: 't', expiraEm: new Date(Date.now() + 900_000).toISOString(),
  usuario: { id: 1, nome: 'Maria', login: 'maria', perfis: ['FARMACIA'], trocarSenha: false },
};

describe('LoginComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('já conectado em outro lugar: pergunta antes de encerrar a outra sessão', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const tela = fixture.componentInstance;
    const redesenhar = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    };
    const conflito = () => http.expectOne('/api/auth/login').flush(
      { detail: 'Já conectado', conectadoDesde: '2026-12-22T08:12:00' }, { status: 409, statusText: 'Conflict' });
    Object.assign(tela, { login: 'maria', senha: 'x' });
    tela.entrar();
    conflito();
    redesenhar();
    expect(fixture.nativeElement.textContent).toContain('Entrou em 22/12 às 08:12');

    tela.cancelarTroca();
    redesenhar();
    expect(fixture.nativeElement.querySelector('.modal')).toBeNull();
    expect(tela.senha).toBe('');

    tela.senha = 'x';
    tela.entrar();
    conflito();
    redesenhar();
    (fixture.nativeElement.querySelector('.modal .btn-primary') as HTMLButtonElement).click();
    const confirmado = http.expectOne('/api/auth/login');
    expect(confirmado.request.body.encerrarOutra).toBe(true);
    confirmado.flush(RESPOSTA);
    expect(TestBed.inject(AuthService).logado).toBe(true);
  });

  it('quem foi desconectado volta ao login com o aviso', async () => {
    const auth = TestBed.inject(AuthService);
    auth.entrar('maria', 'x').subscribe();
    http.expectOne('/api/auth/login').flush(RESPOSTA);
    const naoAutorizado = { status: 401, statusText: 'Unauthorized' };
    TestBed.inject(HttpClient).get('/api/produtos').subscribe({ error: () => undefined });
    http.expectOne('/api/produtos').flush(null, naoAutorizado);
    // Sem nova tentativa: a API já disse o motivo
    http.expectOne('/api/auth/refresh').flush({ substituidaEm: '2026-12-22T10:35:00' }, naoAutorizado);
    expect(auth.logado).toBe(false);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toContain('/login'));

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert-warning').textContent).toContain('22/12 às 10:35');
    expect(fixture.nativeElement.querySelectorAll('.alert-warning').length).toBe(1);
  });
});
