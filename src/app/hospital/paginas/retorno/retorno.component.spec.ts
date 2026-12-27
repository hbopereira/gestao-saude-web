import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { hoje } from '../../../util/validacoes';
import { RegistrarRetornoComponent } from './components/registrar-retorno/registrar-retorno.component';
import { RetornoComponent } from './retorno.component';

const pagina = (content: object[]) => ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages: 1 } });
const RETORNO = {
  id: 4, pacienteNome: 'Maria da Silva', telefone: '43999990000', posto: 'Posto Central', ate: '2020-01-01', recado: 'Medir a pressão',
  status: 'PENDENTE', observacao: null, registradoEm: null, registradoPor: null, farmacia: { itens: 2, entregues: 1 },
};

describe('RetornoComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posto vê quem não voltou e remarca', () => {
    const fixture = TestBed.createComponent(RetornoComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/retornos/POSTO').flush(pagina([RETORNO]));
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('Não voltou');
    expect(texto).toContain('Retirou 1 de 2 medicamentos');
    expect(texto).toContain('(43) 99999-0000');

    fixture.nativeElement.querySelector('tbody .btn-outline-primary').click();
    fixture.detectChanges();
    const janela: RegistrarRetornoComponent = fixture.debugElement.query(By.directive(RegistrarRetornoComponent)).componentInstance;
    janela.resultado = 'REMARCADO';
    expect(janela.valido()).toBe(false);
    janela.novaData = hoje();
    janela.registrar();
    const envio = http.expectOne('/api/retornos/POSTO/4/registro');
    expect(envio.request.body).toEqual({ resultado: 'REMARCADO', novaData: hoje(), observacao: null });
    envio.flush(null);
    http.expectOne((r) => r.url === '/api/retornos/POSTO').flush(pagina([]));
    fixture.destroy();
  });
});
