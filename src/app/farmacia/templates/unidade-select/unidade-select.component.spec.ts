import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../../seguranca/auth.service';
import { UnidadeSelectComponent } from './unidade-select.component';

describe('UnidadeSelectComponent', () => {
  const abrir = async (unidadeDoUsuario: number | null, unidadeId: number | null, movimenta: boolean,
    satelites: number[] = [], aceitaSatelites = true) => {
    TestBed.configureTestingModule({ imports: [UnidadeSelectComponent], providers: [provideHttpClient(), provideHttpClientTesting()] });
    vi.spyOn(TestBed.inject(AuthService), 'unidadeSaudeId', 'get').mockReturnValue(unidadeDoUsuario);
    vi.spyOn(TestBed.inject(AuthService), 'satelites', 'get').mockReturnValue(satelites);
    const fixture = TestBed.createComponent(UnidadeSelectComponent);
    fixture.componentRef.setInput('unidadeId', unidadeId);
    fixture.componentRef.setInput('movimenta', movimenta);
    fixture.componentRef.setInput('satelites', aceitaSatelites);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).match((r) => r.url.endsWith('/unidades-saude/43'))
      .forEach((r) => r.flush({ id: 43, nome: 'Posto da Vila' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('input')!;
  };

  it('prende na unidade do usuário a tela que mexe no estoque', async () => {
    const campo = await abrir(43, 43, true);
    expect(campo.value).toBe('Posto da Vila');
    expect(campo.disabled).toBe(true);
  });

  it('deixa escolher a satélite da própria unidade, menos na compra e na dispensação', async () => {
    expect((await abrir(43, 43, true, [50])).disabled).toBe(false);
    TestBed.resetTestingModule();
    expect((await abrir(43, 43, true, [50], false)).disabled).toBe(true);
  });

  it('deixa trocar a unidade no filtro de consulta', async () => {
    const campo = await abrir(43, 43, false);
    expect(campo.value).toBe('Posto da Vila');
    expect(campo.disabled).toBe(false);
  });

  it('deixa escolher qualquer unidade quem não tem uma definida', async () => {
    const campo = await abrir(null, null, true);
    expect(campo.disabled).toBe(false);
  });
});
