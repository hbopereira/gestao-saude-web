import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AgendaTransporteComponent } from './agenda-transporte.component';

describe('AgendaTransporteComponent', () => {
  let component: AgendaTransporteComponent;
  let http: HttpTestingController;
  const carro = (id: number, ativo = true) => ({ id, modelo: 'Carro ' + id, placa: 'TST000' + id, tipo: 'CARRO', capacidade: 4, ativo });
  const pagina = (content: object[], totalPages = 1) =>
    ({ content, page: { size: 10, number: 0, totalElements: content.length, totalPages } });
  const viagem = (id: number, veiculo: object) => ({
    id, veiculo, motorista: { id: 1, nome: 'M', telefone: null }, destino: 'D' + id, passageiros: 1, observacao: null, status: 'AGENDADA',
    saidaPrevista: component.dia + 'T08:00:00', retornoPrevisto: component.dia + 'T09:00:00',
  });
  const veiculos = () => http.expectOne((r) => r.url === '/api/veiculos');
  const viagens = () => http.expectOne((r) => r.url === '/api/viagens');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgendaTransporteComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AgendaTransporteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // O carro 2 está em outra página e o 9 foi inativado
    viagens().flush(pagina([viagem(1, carro(1)), viagem(2, carro(2)), viagem(3, carro(9, false))]));
    expect(component.carregando).toBe(true);
    veiculos().flush(pagina([carro(1)], 2));
  });

  afterEach(() => http.verify());

  it('busca os carros por página sem buscar as viagens de novo', () => {
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([1, 9]);
    component.irParaPagina(1);
    const segunda = veiculos();
    expect(segunda.request.params.get('page')).toBe('1');
    segunda.flush(pagina([carro(2)], 2));
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([2]);
    expect(component.linhas[0].viagens.length).toBe(1);
  });

  it('imprime as viagens do dia de todas as páginas', () => {
    window.scrollTo = () => {};
    component.imprimirAgenda();
    expect(component.folha?.linhas.length).toBe(3);
  });

  it('com um veículo no filtro mostra só ele', () => {
    component.veiculoId = 2;
    component.filtrarVeiculo();
    http.expectOne('/api/veiculos/2').flush(carro(2));
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([2]);
    expect(component.eventos.length).toBe(1);
  });
});
