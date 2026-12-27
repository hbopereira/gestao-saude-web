import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Viagem } from '../../model/transporte';
import { CorrigirHorariosComponent } from './corrigir-horarios.component';

describe('CorrigirHorariosComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('a coordenação desfaz a volta registrada sem querer', () => {
    const fixture = TestBed.createComponent(CorrigirHorariosComponent);
    fixture.componentRef.setInput('viagem', {
      id: 1, destino: 'Londrina', status: 'CONCLUIDA', veiculo: { modelo: 'Ducato', placa: 'TST1A05' }, motorista: { nome: 'João' },
      saidaEm: '2026-12-25T05:04:12', chegouDestinoEm: '2026-12-25T08:42:10', retornoEm: '2026-12-25T08:43:00',
      kmSaida: 1000, kmRetorno: 1250, ocorrencia: null,
    } as Viagem);
    fixture.detectChanges();
    const tela = fixture.nativeElement as HTMLElement;
    tela.querySelector<HTMLButtonElement>('[aria-label="Desfazer a volta"]')!.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(tela.textContent).toContain('a viagem fica em andamento de novo');
    fixture.componentInstance.salvar();
    const envio = http.expectOne({ method: 'PUT', url: '/api/viagens/1/horarios' });
    expect(envio.request.body).toEqual({ saidaEm: '2026-12-25T05:04', chegouDestinoEm: '2026-12-25T08:42', retornoEm: null, kmSaida: 1000, kmRetorno: null, ocorrencia: '' });
    envio.flush({});
  });
});
