import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfiguracaoHospitalComponent } from './configuracao-hospital.component';

describe('ConfiguracaoHospitalComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<ConfiguracaoHospitalComponent>;
  let tela: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ConfiguracaoHospitalComponent);
    tela = fixture.nativeElement;
    fixture.detectChanges();
  });

  const abrir = (nome: string) => {
    [...tela.querySelectorAll<HTMLButtonElement>('.nav-link')].find((b) => b.textContent!.trim() === nome)!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const escondido = (id: string) => !!tela.querySelector('#' + id)!.closest('[hidden]');

  it('mostra uma aba por vez, e só carrega a lista quando a aba é aberta', () => {
    expect(escondido('enderecoTv')).toBe(false);
    expect(escondido('diasReceita')).toBe(true);
    expect(tela.querySelector('app-cadastro-leitos')).toBeNull();

    abrir('Leitos');
    expect(escondido('enderecoTv')).toBe(true);
    expect(escondido('nomeLeito')).toBe(false);
    expect(tela.querySelector('app-cadastro-exames')).toBeNull();
  });

  it('o que foi digitado continua ao trocar de aba', async () => {
    abrir('Exames');
    await fixture.whenStable();
    const campo = tela.querySelector<HTMLInputElement>('#nomeExame')!;
    campo.value = 'Hemograma';
    campo.dispatchEvent(new Event('input'));
    abrir('Estoque e receita');
    expect(escondido('nomeExame')).toBe(true);
    abrir('Exames');
    expect(tela.querySelector('#nomeExame')).toBe(campo);
    expect(campo.value).toBe('Hemograma');
    // Abrir de novo não busca de novo
    expect(http.match((r) => r.method === 'GET' && r.url.includes('exame') && r.params.has('page')).length).toBe(1);
  });
});
