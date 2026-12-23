import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AdicionarPessoaComponent } from '../viagem/adicionar-pessoa.component';
import { AgendaTransporteComponent } from './agenda-transporte.component';

describe('AgendaTransporteComponent', () => {
  let component: AgendaTransporteComponent;
  let http: HttpTestingController;
  let fixture: ComponentFixture<AgendaTransporteComponent>;
  const tela = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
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
    fixture = TestBed.createComponent(AgendaTransporteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // O carro 2 está em outra página e o 9 foi inativado
    viagens().flush(pagina([viagem(1, carro(1)), viagem(2, carro(2)), viagem(3, carro(9, false))]));
    expect(component.carregando).toBe(true);
    veiculos().flush(pagina([carro(1)], 2));
  });

  afterEach(() => {
    http.match((r) => r.url === '/api/viagens/pessoas').forEach((r) => r.flush([]));
    http.verify();
  });

  it('mostra o motorista e os passageiros, buscando só os nomes das viagens da página', () => {
    expect(tela().textContent).toContain('Passageiros (1 de 4 lugares): carregando...');
    const nomes = http.expectOne((r) => r.url === '/api/viagens/pessoas');
    expect(nomes.request.params.get('ids')).toBe('1,3');
    nomes.flush([{ viagemId: 1, nome: 'Maria', acompanhante: false }]);
    const linhas = [...tela().querySelectorAll('table:not(.calendario) tbody tr')].map((l) => l.textContent);
    expect(linhas[0]).toContain('Motorista: M');
    expect(linhas[0]).toContain('Passageiros (1 de 4 lugares): Maria');
    expect(linhas[1]).toContain('nomes não informados');
    // Os nomes já buscados não são pedidos de novo
    component.montar();
    http.expectNone((r) => r.url === '/api/viagens/pessoas');
  });

  it('adiciona pessoa pela janela, sem sair da agenda', () => {
    http.expectOne((r) => r.url === '/api/viagens/pessoas').flush([{ viagemId: 1, nome: 'Maria', acompanhante: false }]);
    const botao = (texto: string) => [...tela().querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;
    botao('Adicionar pessoa').click();
    tela();
    const janela = fixture.debugElement.query(By.directive(AdicionarPessoaComponent)).componentInstance as AdicionarPessoaComponent;
    expect(janela.valido()).toBe(false);
    const maria = { nome: 'Maria', localPartida: 'Residência', destino: 'Hospital Bom Jesus', acompanhante: false };
    http.expectOne('/api/viagens/1/pessoas').flush([maria]);
    expect(janela.nova.destino).toBe('Hospital Bom Jesus');
    Object.assign(janela.nova, { nome: ' José ', localPartida: 'Hospital', acompanhante: true });
    janela.adicionar();
    const envio = http.expectOne({ method: 'POST', url: '/api/viagens/1/pessoas' });
    expect(envio.request.body).toEqual({ nome: 'José', localPartida: 'Hospital', destino: 'Hospital Bom Jesus', acompanhante: true });
    envio.flush({ ...viagem(1, carro(1)), passageiros: 3 });
    expect(tela().textContent).toContain('Passageiros (3 de 4 lugares): Maria, José (com acompanhante)');
    // A janela continua aberta para a próxima, que só cabe sem acompanhante
    expect(janela.nova.nome).toBe('');
    Object.assign(janela.nova, { nome: 'Ana', localPartida: 'Hospital', acompanhante: true });
    expect(janela.valido()).toBe(false);
    janela.nova.acompanhante = false;
    expect(janela.valido()).toBe(true);
    botao('Fechar').click();
    expect(tela().querySelector('.modal')).toBeNull();
  });

  it('busca os carros por página sem buscar as viagens de novo', () => {
    expect(component.linhas.map((l) => l.veiculo.id)).toEqual([1, 9]);
    component.irParaPagina(1);
    const segunda = veiculos();
    expect(segunda.request.params.get('page')).toBe('1');
    expect(segunda.request.params.get('size')).toBe('5');
    // A página atual continua na tela até a próxima chegar
    expect(tela().textContent).toContain('Carro 1');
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
