import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { AuthService } from './seguranca/auth.service';

describe('Rotas dos módulos', () => {
  async function abrir(perfis: string[], url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(AuthService).usuario = { id: 1, nome: 'Maria', login: 'maria', perfis, trocarSenha: false };
    await (await RouterTestingHarness.create()).navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  it('cada perfil abre só as telas do próprio módulo', async () => {
    expect(await abrir(['TRANSPORTE'], '/transporte')).toBe('/transporte/agenda');
    TestBed.resetTestingModule();
    expect(await abrir(['TRANSPORTE'], '/farmacia/produtos')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['FARMACIA'], '/transporte/viagens')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['FARMACIA'], '/hospital')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['FARMACIA'], '/farmacia/produtos')).toBe('/farmacia/produtos');
  });
});
