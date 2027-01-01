import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { PainelFarmacia } from '../../farmacia/paginas/painel-farmacia/model/painel-farmacia';
import { PainelFarmaciaComponent } from '../../farmacia/paginas/painel-farmacia/painel-farmacia.component';
import { AuthService } from '../../seguranca/auth.service';
import { PainelTransporte } from '../../transporte/paginas/painel-transporte/model/painel-transporte';
import { PainelTransporteComponent } from '../../transporte/paginas/painel-transporte/painel-transporte.component';
import { InicioComponent } from './inicio.component';

const PAINEL: PainelFarmacia = {
  indicadores: { produtosAtivos: 3, unidadesAtivas: 2, lotesComSaldo: 4, lotesVencidos: 1, lotesAVencer: 2, produtosAbaixoMinimo: 1 },
  movimentacaoMensal: [{ mes: '2026-11', entradas: 10, saidas: 4 }, { mes: '2026-12', entradas: 120, saidas: 85 }],
  saidasPorTipo: [{ nome: 'DISPENSACAO', quantidade: 80 }, { nome: 'PERDA', quantidade: 5 }],
  estoquePorUnidade: [{ nome: 'UBS Central', quantidade: 35 }],
  maisDispensados: [{ nome: 'Dipirona 500 mg', quantidade: 80 }],
  abaixoDoMinimo: [{ id: 1, produto: 'Dipirona 500 mg', saldo: 35, estoqueMinimo: 50 }],
  proximosVencimentos: [],
};

const TRANSPORTE: PainelTransporte = {
  indicadores: { veiculosAtivos: 5, motoristasAtivos: 3, viagensHoje: 2, emAndamento: 1, passageirosNoMes: 40, kmNoMes: 1250 },
  viagensPorMes: [{ nome: '2026-12', quantidade: 9 }],
  viagensPorVeiculo: [{ nome: 'Van ABC1D23', quantidade: 9 }],
  cnhsVencendo: [{ id: 1, motorista: 'João', validade: '2027-01-05' }],
};

describe('InicioComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function criar(perfis: string[]) {
    TestBed.inject(AuthService).usuario = { id: 1, nome: 'Maria', login: 'maria', perfis, trocarSenha: false };
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    return fixture;
  }

  const secoes = (el: HTMLElement) => [...el.querySelectorAll('.titulo-secao')].map((s) => s.textContent?.trim());

  it('admin vê os indicadores de todos os módulos', () => {
    const fixture = criar(['ADMIN']);
    http.expectOne('/api/backup').flush({ situacao: 'EM_DIA', ultimoEm: '2026-12-26T22:00:00', motivo: null });
    http.expectOne('/api/painel/farmacia').flush(PAINEL);
    http.expectOne('/api/pronto-atendimento/resumo').flush({
      aguardandoClassificacao: 1, aguardandoMedico: 2, emAtendimento: 0, emObservacao: 0, encerradosHoje: 7,
    });
    http.expectOne('/api/painel/hospital').flush({ atendimentosPorMes: [], chegadasPorHora: [], atendimentosPorCor: [], examesPendentes: [] });
    http.expectOne('/api/painel/transporte').flush(TRANSPORTE);
    fixture.detectChanges();
    expect(secoes(fixture.nativeElement)).toEqual(['Assistência Farmacêutica', 'Sistema Hospitalar', 'Transporte Sanitário']);
    expect(fixture.nativeElement.querySelector('app-aviso-backup').textContent.trim()).toBe('');
  });

  it('transporte vê só o próprio módulo, com o aviso de CNH', () => {
    const fixture = criar(['TRANSPORTE']);
    http.expectOne('/api/painel/transporte').flush(TRANSPORTE);
    fixture.detectChanges();
    expect(secoes(fixture.nativeElement)).toEqual(['Transporte Sanitário']);
    expect(fixture.debugElement.query(By.directive(PainelTransporteComponent)).componentInstance.viagensPorMes.rotulos).toEqual(['dez/26']);
    expect(fixture.nativeElement.textContent).toContain('João: 05/01/2027');
  });

  it('farmácia vê só o próprio módulo, com os gráficos montados', () => {
    const fixture = criar(['FARMACIA']);
    http.expectOne('/api/painel/farmacia').flush(PAINEL);
    fixture.detectChanges();
    const componente: PainelFarmaciaComponent = fixture.debugElement.query(By.directive(PainelFarmaciaComponent)).componentInstance;

    expect(secoes(fixture.nativeElement)).toEqual(['Assistência Farmacêutica']);
    expect(componente.movimentacao.rotulos).toEqual(['nov/26', 'dez/26']);
    expect(componente.movimentacao.series.map((s) => s.nome)).toEqual(['Entradas', 'Saídas']);
    expect(componente.saidasPorTipo.rotulos).toEqual(['Dispensação', 'Perda']);
    expect(fixture.nativeElement.textContent).toContain('Abaixo do estoque mínimo');
  });
});
