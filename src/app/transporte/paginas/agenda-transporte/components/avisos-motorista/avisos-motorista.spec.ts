import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Viagem } from '../../../../model/transporte';
import { hoje } from '../../../../../util/validacoes';
import { CorrigirHorariosComponent } from '../../../viagem/components/corrigir-horarios/corrigir-horarios.component';
import { AvisosMotoristaComponent } from './avisos-motorista.component';

describe('Avisos do motorista na agenda', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('mostra quem chegou e tira o aviso depois do Ciente', () => {
    const fixture = TestBed.createComponent(AvisosMotoristaComponent);
    fixture.detectChanges();
    const listar = (content: object[]) => http.expectOne((r) => r.url === '/api/avisos-viagem')
      .flush({ content, page: { size: 5, number: 0, totalElements: content.length, totalPages: 1 } });
    listar([{ id: 4, momento: 'DESTINO', quando: hoje() + 'T08:42:10', viagemId: 1, motorista: 'João', destino: 'Londrina', veiculo: 'Ducato', placa: 'TST1A05' }]);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const tela = fixture.nativeElement as HTMLElement;
    expect(tela.textContent!.replace(/\s+/g, ' ')).toContain('João chegou ao destino Londrina, às 08:42.');
    tela.querySelector('button')!.click();
    http.expectOne({ method: 'POST', url: '/api/avisos-viagem/4/ciente' }).flush(null);
    listar([]);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(tela.textContent).not.toContain('João');
  });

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
