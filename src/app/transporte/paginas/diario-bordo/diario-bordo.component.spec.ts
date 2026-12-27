import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { DiarioBordoComponent } from './diario-bordo.component';

const linha = (id: number, dados: object) => ({
  id, saidaEm: '2026-12-01T05:04:00', chegouDestinoEm: '2026-12-01T08:42:00', retornoEm: '2026-12-01T13:10:00', motoristaId: 1,
  motorista: 'João', destino: 'Destino ' + id, kmSaida: 1000, kmRetorno: 1250, pessoas: 3, ocorrencia: null, kmSemRegistro: null,
  corrigidaEm: null, corrigidaPor: null, ...dados,
});
const DIARIO = {
  modelo: 'Ducato', placa: 'TST1A05',
  viagens: [
    linha(1, { kmSemRegistro: 18, ocorrencia: 'Pneu furado' }),
    linha(2, { kmSemRegistro: -5, retornoEm: '2026-12-02T01:00:00', kmRetorno: null }),
  ],
  abastecimentos: [{ id: 9, viagemId: 1, quando: '2026-12-01T09:00:00', motoristaId: 1, motorista: 'João', km: 1100, litros: 40.5, valor: 243 }],
  totais: { viagens: 2, pessoas: 6, km: 250, kmSemRegistro: 18, viagensSemKm: 1, litros: 40.5, valor: 243, kmPorLitro: null },
};

describe('Diário de bordo', () => {
  it('mostra o mês do veículo, avisa os km estranhos e cancela abastecimento com motivo', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DiarioBordoComponent);
    fixture.detectChanges();
    const tela = fixture.componentInstance;
    const texto = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    };
    expect(texto()).toContain('Escolha o veículo');

    Object.assign(tela, { veiculoId: 4, mes: '2026-12' });
    tela.carregar();
    http.expectOne('/api/diario-bordo?veiculoId=4&mes=2026-12').flush(DIARIO);
    expect(texto()).toContain('18 km sem viagem registrada antes desta saída');
    expect(texto()).toContain('é menor que o final da anterior');
    expect(texto()).toContain('Pneu furado');
    expect(texto()).toContain('Sem km');
    // Voltou no dia seguinte
    expect(texto()).toContain('02/12 01:00');
    expect(texto()).toContain('1 viagem está sem km');

    expect(texto()).not.toContain('Só as viagens');
    tela.motoristaId = 1;
    expect(texto()).toContain('Só as viagens e os abastecimentos de João');
    tela.motoristaId = null;

    tela.pedirCancelamento(tela.diario!.abastecimentos[0]);
    texto();
    tela.cancelar('Digitado errado');
    http.expectOne('/api/abastecimentos/9/cancelamento').flush(null);
    http.expectOne('/api/diario-bordo?veiculoId=4&mes=2026-12').flush({ ...DIARIO, abastecimentos: [] });
    expect(texto()).toContain('Nenhum abastecimento neste mês');
    http.verify();
    fixture.destroy();
  });
});
