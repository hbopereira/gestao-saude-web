import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../seguranca/auth.service';
import { GraficosHospitalComponent } from './components/graficos-hospital/graficos-hospital.component';
import { PainelHospital } from './model/painel-hospital';
import { PainelHospitalComponent } from './painel-hospital.component';

const RESUMO = { aguardandoClassificacao: 1, aguardandoMedico: 2, emAtendimento: 0, emObservacao: 0, aguardandoAmbulancia: 0, noPapel: 0, encerradosHoje: 7 };

const PAINEL: PainelHospital = {
  atendimentosPorMes: [{ nome: '2026-12', quantidade: 40 }, { nome: '2027-01', quantidade: 3 }],
  chegadasPorHora: [{ nome: '0', quantidade: 1 }, { nome: '9', quantidade: 12 }],
  atendimentosPorCor: [{ nome: 'VERMELHO', quantidade: 2 }, { nome: 'VERDE', quantidade: 30 }, { nome: 'SEM_CLASSIFICACAO', quantidade: 4 }],
  examesPendentes: [{ nome: 'NO_HOSPITAL', quantidade: 0 }, { nome: 'ATRASADO', quantidade: 5 }],
};

describe('PainelHospitalComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PainelHospitalComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function criar(perfil: string) {
    TestBed.inject(AuthService).usuario = { id: 1, nome: 'Maria', login: 'maria', perfis: [perfil], trocarSenha: false };
    const fixture = TestBed.createComponent(PainelHospitalComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('enfermagem vê os números do momento e os gráficos, com as cores da classificação', () => {
    const fixture = criar('ENFERMAGEM');
    http.expectOne('/api/pronto-atendimento/resumo').flush(RESUMO);
    http.expectOne('/api/painel/hospital').flush(PAINEL);
    fixture.detectChanges();
    const graficos: GraficosHospitalComponent = fixture.debugElement.query(By.directive(GraficosHospitalComponent)).componentInstance;

    expect(fixture.nativeElement.textContent).toContain('Encerrados hoje');
    expect(fixture.nativeElement.querySelectorAll('app-grafico').length).toBe(4);
    expect(graficos.porMes.rotulos).toEqual(['dez/26', 'jan/27']);
    expect(graficos.porHora.rotulos).toEqual(['0h', '9h']);
    expect(graficos.porCor.rotulos).toEqual(['Vermelho', 'Verde', 'Sem classificação']);
    expect(graficos.porCor.series[0].cores).toEqual(['#d6313c', '#2f9e54', '#878787']);
    expect(graficos.exames.rotulos).toEqual(['A fazer no hospital', 'Depois da alta, atrasado']);
  });

  it('recepção vê só os números do momento', () => {
    const fixture = criar('RECEPCAO');
    http.expectOne('/api/pronto-atendimento/resumo').flush(RESUMO);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-graficos-hospital')).toBeNull();
  });

  it('faturamento vê só os gráficos', () => {
    const fixture = criar('FATURAMENTO');
    http.expectOne('/api/painel/hospital').flush(PAINEL);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.indicador').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('app-grafico').length).toBe(4);
  });

  it('erro nos gráficos não esconde os números e permite tentar de novo', () => {
    const fixture = criar('MEDICO');
    http.expectOne('/api/pronto-atendimento/resumo').flush(RESUMO);
    http.expectOne('/api/painel/hospital').flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.indicador').length).toBe(7);

    fixture.nativeElement.querySelector('app-graficos-hospital .alert button').click();
    http.expectOne('/api/painel/hospital').flush(PAINEL);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-graficos-hospital .alert')).toBeNull();
  });
});
