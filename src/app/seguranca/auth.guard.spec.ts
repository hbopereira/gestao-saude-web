import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

function verificar(url: string, perfis?: string[]): boolean | UrlTree {
  const rota = { data: perfis ? { perfis } : {} } as unknown as ActivatedRouteSnapshot;
  return TestBed.runInInjectionContext(() => authGuard(rota, { url } as RouterStateSnapshot)) as boolean | UrlTree;
}

describe('authGuard', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('manda para o login guardando a tela pedida', () => {
    expect(router.serializeUrl(verificar('/farmacia/saidas') as UrlTree)).toBe('/login?retorno=%2Ffarmacia%2Fsaidas');
  });

  it('bloqueia tela de outro perfil e libera a do próprio perfil', () => {
    auth.usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: ['FARMACIA'], trocarSenha: false };
    expect(router.serializeUrl(verificar('/administracao/usuarios', ['ADMIN']) as UrlTree)).toBe('/');
    expect(verificar('/farmacia/saidas')).toBe(true);
  });

  it('obriga a trocar a senha provisória antes de usar o sistema', () => {
    auth.usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: ['FARMACIA'], trocarSenha: true };
    expect(router.serializeUrl(verificar('/farmacia/saidas') as UrlTree)).toBe('/trocar-senha');
    expect(verificar('/trocar-senha')).toBe(true);
  });

  it('leva quem é só motorista direto para as viagens dele', () => {
    auth.usuario = { id: 1, nome: 'João', login: 'joao', perfis: ['MOTORISTA'], trocarSenha: false };
    expect(router.serializeUrl(verificar('/inicio') as UrlTree)).toBe('/minhas-viagens');
    expect(verificar('/minhas-viagens', ['MOTORISTA'])).toBe(true);
    auth.usuario = { ...auth.usuario, perfis: ['MOTORISTA', 'TRANSPORTE'] };
    expect(verificar('/inicio')).toBe(true);
  });
});
