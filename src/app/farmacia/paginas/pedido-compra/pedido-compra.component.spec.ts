import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { SugestaoCompraComponent } from '../sugestao-compra/sugestao-compra.component';
import { NovoPedidoComponent } from './components/novo-pedido/novo-pedido.component';
import { PedidoCompraComponent } from './pedido-compra.component';

const pagina = (content: object[]) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const PEDIDO = {
  id: 5, status: 'PARCIAL', dataPedido: '2020-01-01T08:00:00', previsaoEntrega: '2020-01-10', usuario: { nome: 'Ana' },
  fornecedor: { razaoSocial: 'Distribuidora', cnpj: '11222333000181' }, unidadeSaude: { nome: 'Almoxarifado' },
  itens: [{ id: 1, produto: { id: 1, nome: 'Gaze' }, quantidade: 100, quantidadeRecebida: 80, valorUnitario: 0.5 }],
};

describe('Compras', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PedidoCompraComponent, SugestaoCompraComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve levar os produtos escolhidos na sugestão para o novo pedido', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const tela = TestBed.createComponent(SugestaoCompraComponent);
    tela.detectChanges();
    const s = { nome: 'Gaze', concentracao: null, estoqueMinimo: 0, consumoMensal: 0, saldo: 0, aReceber: 0, diasDeEstoque: null };
    http.expectOne((r) => r.url === '/api/pedidos-compra/sugestao' && r.params.get('mesesCobertura') === '3')
      .flush(pagina([{ ...s, produtoId: 1, sugerido: 190 }, { ...s, produtoId: 2, nome: 'Luva', sugerido: 0 }]));
    const sugestao = tela.componentInstance;
    sugestao.alternarPagina();
    // Sem sugestão, a quantidade precisa ser digitada
    expect(sugestao.podeCriar()).toBe(false);
    sugestao.escolhidos.get(2)!.quantidade = 10;
    sugestao.criarPedido();
    expect(navegar).toHaveBeenCalledWith('/farmacia/pedidos-compra');

    const fixture = TestBed.createComponent(PedidoCompraComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pedidos-compra').flush(pagina([]));
    const component: NovoPedidoComponent = fixture.debugElement.query(By.directive(NovoPedidoComponent)).componentInstance;
    expect(component.formValido()).toBe(false);
    component.novo.fornecedorId = 4;
    component.novo.unidadeSaudeId = 3;
    component.itens[0].valorUnitario = 0.5;
    component.salvar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/pedidos-compra' });
    expect(requisicao.request.body).toEqual({
      fornecedorId: 4, unidadeSaudeId: 3, previsaoEntrega: null, observacao: null,
      itens: [{ produtoId: 1, quantidade: 190, valorUnitario: 0.5 }, { produtoId: 2, quantidade: 10, valorUnitario: null }],
    });
    requisicao.flush(PEDIDO);
    http.expectOne((r) => r.url === '/api/pedidos-compra').flush(pagina([PEDIDO]));
    expect(component.itens).toEqual([]);
  });

  it('deve mostrar o que falta, o atraso e imprimir o pedido', () => {
    const fixture = TestBed.createComponent(PedidoCompraComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/pedidos-compra' && r.params.get('emAberto') === 'true').flush(pagina([PEDIDO]));
    const texto = () => {
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
      return fixture.nativeElement.textContent;
    };
    expect(texto()).toContain('80 de 100');
    expect(texto()).toContain('Atrasado');
    fixture.componentInstance.imprimirPedido(PEDIDO as never);
    expect(texto()).toContain('Pedido de compra nº 5');
    expect(texto()).toContain('01/01/2020');
  });
});
