import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { AuthService } from './seguranca/auth.service';

// Carrega várias telas sob demanda: precisa de mais que os 5 s padrão em um computador ocupado
const PRAZO = 20_000;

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
  }, PRAZO);

  it('no hospital, cada perfil abre as telas do seu trabalho', async () => {
    expect(await abrir(['RECEPCAO'], '/hospital')).toBe('/hospital/recepcao');
    TestBed.resetTestingModule();
    expect(await abrir(['RECEPCAO'], '/hospital/consulta')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['ENFERMAGEM'], '/hospital/classificacao')).toBe('/hospital/classificacao');
    TestBed.resetTestingModule();
    expect(await abrir(['MEDICO'], '/hospital/acessos')).toBe('/inicio');
    for (const url of ['/hospital/recepcao', '/hospital/fichas', '/hospital/plantao', '/pacientes']) {
      TestBed.resetTestingModule();
      expect(await abrir(['MEDICO'], url)).toBe('/inicio');
    }
    TestBed.resetTestingModule();
    expect(await abrir(['ENFERMAGEM'], '/hospital/fichas')).toBe('/hospital/fichas');
    TestBed.resetTestingModule();
    expect(await abrir(['ENFERMAGEM'], '/hospital/recepcao')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['ENFERMAGEM'], '/hospital/plantao')).toBe('/hospital/plantao');
    TestBed.resetTestingModule();
    expect(await abrir(['FARMACIA'], '/farmacia/pacientes')).toBe('/pacientes');
  }, PRAZO);

  it('o posto de saúde só abre a tela de acompanhamento', async () => {
    expect(await abrir(['POSTO'], '/hospital/acompanhamento')).toBe('/hospital/acompanhamento');
    TestBed.resetTestingModule();
    expect(await abrir(['POSTO'], '/hospital/recepcao')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['POSTO'], '/pacientes')).toBe('/inicio');
    TestBed.resetTestingModule();
    expect(await abrir(['RECEPCAO'], '/hospital/acompanhamento')).toBe('/inicio');
  }, PRAZO);
});
