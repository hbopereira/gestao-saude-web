import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { ItensLancadosComponent } from './components/itens-lancados/itens-lancados.component';
import { ItensNotaComponent } from './components/itens-nota/itens-nota.component';
import { LancarNotaComponent } from './components/lancar-nota/lancar-nota.component';
import { NotaFiscalComponent } from './nota-fiscal.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const NOTA = {
  id: 5, numero: '123', serie: '1', dataEmissao: '2026-12-01', valorTotal: 50, dataRegistro: '2026-12-02T10:00:00',
  fornecedor: { razaoSocial: 'Distribuidora' }, unidadeSaude: { nome: 'Almoxarifado' }, usuario: { nome: 'Ana' },
};

describe('NotaFiscalComponent', () => {
  let component: NotaFiscalComponent;
  let fixture: ComponentFixture<NotaFiscalComponent>;
  let http: HttpTestingController;
  let nova: LancarNotaComponent;
  let digitacao: ItensNotaComponent;
  const lista = () => http.expectOne((r) => r.method === 'GET' && r.url === '/api/notas-fiscais');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotaFiscalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NotaFiscalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    lista().flush(pagina([NOTA]));
    nova = fixture.debugElement.query(By.directive(LancarNotaComponent)).componentInstance;
    digitacao = fixture.debugElement.query(By.directive(ItensNotaComponent)).componentInstance;
  });

  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };

  afterEach(() => http.verify());

  it('deve somar os itens, avisar a diferença e enviar no formato da API', () => {
    digitacao.produtos.buscar('', 0).subscribe();
    http.expectOne((r) => r.url === '/api/produtos/resumos').flush(pagina([{ id: 1, nome: 'Gaze' }]));
    nova.nota = {
      fornecedorId: 4, unidadeSaudeId: 3, numero: ' 123 ', serie: '', dataEmissao: nova.hoje, valorTotal: 0.3, observacao: '',
    };
    const item = { produtoId: 1, numeroLote: ' a1 ', validade: '2090-01-01', quantidade: 3, valorUnitario: 0, cnpjFabricante: '' };
    digitacao.item = item;
    expect(digitacao.itemValido()).toBe(false);
    digitacao.item.valorUnitario = 0.1;
    digitacao.adicionar();
    desenhar();
    // 3 x 0,1 não dá exatamente 0,3 no JavaScript
    expect(nova.diferenca() === 0).toBe(true);
    nova.nota.valorTotal = 10;
    expect(nova.diferenca()).toBe(9.7);
    digitacao.item.produtoId = 1;
    expect(nova.formValido()).toBe(false);
    digitacao.item.produtoId = null;

    nova.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/notas-fiscais' });
    expect(requisicao.request.body).toEqual({
      fornecedorId: 4, unidadeSaudeId: 3, pedidoCompraId: null, numero: '123', serie: '', dataEmissao: nova.hoje, valorTotal: 10, observacao: null,
      itens: [{ produtoId: 1, numeroLote: 'A1', validade: '2090-01-01', quantidade: 3, valorUnitario: 0.1, cnpjFabricante: null }],
    });
    requisicao.flush(NOTA);
    lista().flush(pagina([NOTA]));
    expect(nova.itens).toEqual([]);
    expect(nova.nota.unidadeSaudeId).toBe(3);
  });

  it('deve preencher o item com o que falta do pedido', async () => {
    const gaze = { id: 1, produto: { id: 9, nome: 'Gaze' }, quantidade: 100, quantidadeRecebida: 80, valorUnitario: 0.5 };
    nova.pedido = {
      id: 7, fornecedor: { id: 4, razaoSocial: 'D' }, unidadeSaude: { id: 3, nome: 'U' }, itens: [gaze],
    } as never;
    nova.preencher(gaze as never);
    desenhar();
    await fixture.whenStable();
    desenhar();
    // O campo de busca mostra o nome do produto escolhido pela tela
    expect((fixture.nativeElement.querySelector('#produto') as HTMLInputElement).value).toBe('Gaze');
    Object.assign(digitacao.item, { numeroLote: 'A', validade: '2090-01-01' });
    digitacao.adicionar();
    desenhar();
    expect(nova.itens[0].quantidade).toBe(20);
    expect(nova.falta(gaze as never)).toBe(0);
  });

  it('deve buscar os itens só ao abrir a nota', () => {
    component.alternarItens(NOTA as never);
    desenhar();
    http.expectOne('/api/notas-fiscais/5/itens?page=0&size=20').flush({ content: [
      { id: 1, quantidade: 7, valorUnitario: 0.5, lote: { numero: 'A1', validade: '2090-01-01', produto: { nome: 'Gaze' } } },
    ], page: { size: 20, number: 0, totalElements: 21, totalPages: 2 } });
    desenhar();
    expect(fixture.nativeElement.textContent).toContain('7 de Gaze, lote A1');
    expect(fixture.nativeElement.textContent).toContain('Página 1 de 2');
    const aberta: ItensLancadosComponent = fixture.debugElement.query(By.directive(ItensLancadosComponent)).componentInstance;
    aberta.itens.ir(1);
    http.expectOne('/api/notas-fiscais/5/itens?page=1&size=20').flush(
      { content: [], page: { size: 20, number: 1, totalElements: 21, totalPages: 2 } });
    expect(aberta.itens.pagina).toBe(1);
    component.alternarItens(NOTA as never);
    expect(component.abertaId).toBeNull();
  });
});
