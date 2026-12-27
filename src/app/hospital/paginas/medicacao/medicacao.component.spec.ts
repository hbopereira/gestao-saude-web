import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { Medicacao } from '../../model/medicacao';
import { AplicarMedicacaoComponent } from './components/aplicar-medicacao/aplicar-medicacao.component';
import { MedicacaoComponent } from './medicacao.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const MEDICACAO: Medicacao = {
  id: 7, atendimentoId: 1, senha: 'A001', pacienteNome: 'Maria da Silva', alergias: 'dipirona', medicamento: 'Dipirona 500 mg/ml, injetável',
  dose: '1 ampola', via: 'INTRAVENOSA', status: 'PENDENTE', prescritoEm: '2026-12-24T08:32:00', prescritoPor: 'Dr. João', concluidoEm: null,
  concluidoPor: null, motivo: null, quantidade: null, lote: null,
};

describe('MedicacaoComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('enfermagem vê a alergia e aplica o lote que vence primeiro', () => {
    const fixture = TestBed.createComponent(MedicacaoComponent);
    fixture.detectChanges();
    const listas = http.match((r) => r.url === '/api/medicacoes');
    expect(listas[0].request.params.get('status')).toBe('PENDENTE');
    listas[0].flush(pagina([MEDICACAO]));
    listas[1].flush(pagina([]));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Alergia: dipirona');

    fixture.nativeElement.querySelector('tbody .btn-primary').click();
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/medicacoes/7/lotes').flush(pagina([
      { id: 3, numero: 'A', validade: '2027-01-01', quantidade: 2 }, { id: 4, numero: 'B', validade: '2028-01-01', quantidade: 9 }]));
    const janela: AplicarMedicacaoComponent = fixture.debugElement.query(By.directive(AplicarMedicacaoComponent)).componentInstance;
    expect(janela.loteId).toBe(3);
    janela.quantidade = 3;
    expect(janela.valido()).toBe(false);
    janela.quantidade = 2;
    janela.confirmar();
    const envio = http.expectOne('/api/medicacoes/7/aplicacao');
    expect(envio.request.body).toEqual({ loteId: 3, quantidade: 2 });
    envio.flush(null);
    expect(fixture.componentInstance.aplicando).toBeNull();
    http.match((r) => r.url === '/api/medicacoes').forEach((r) => r.flush(pagina([])));
    fixture.destroy();
  });
});
