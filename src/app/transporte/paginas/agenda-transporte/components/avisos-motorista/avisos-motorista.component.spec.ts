import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { hoje } from '../../../../../util/validacoes';
import { AvisosMotoristaComponent } from './avisos-motorista.component';

describe('AvisosMotoristaComponent', () => {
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
});
