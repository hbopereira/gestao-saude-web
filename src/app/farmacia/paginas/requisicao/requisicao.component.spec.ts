import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { RequisicaoComponent } from './requisicao.component';

const pagina = (content: object[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 },
});
const GAZE = { id: 1, nome: 'Gaze', tipo: 'INSUMO' };
const lote = (id: number, produto: object) => ({ id, numero: `L${id}`, validade: '2090-01-01', quantidade: 30, produto, unidadeSaude: { id: 4 } });
const REQUISICAO = {
  id: 7, solicitante: { id: 3, nome: 'Posto' }, fornecedora: { id: 4, nome: 'Almoxarifado' }, status: 'PENDENTE',
  itens: [{ id: 1, produto: GAZE, quantidade: 10, quantidadeAtendida: null }],
} as never;

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('RequisicaoComponent', () => {
  let component: RequisicaoComponent;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RequisicaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RequisicaoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    responderLista();
  });

  afterEach(() => http.verify());

  function responderLista() {
    const requisicao = http.expectOne((r) => r.method === 'GET' && r.url === '/api/requisicoes');
    expect(requisicao.request.params.get('status')).toBe('PENDENTE');
    requisicao.flush(pagina([]));
  }

  it('deve montar o pedido sem repetir produto', () => {
    component.buscarProdutos('', 0).subscribe();
    http.expectOne((r) => r.url === '/api/produtos/resumos').flush(pagina([GAZE]));
    component.solicitanteId = 3;
    component.fornecedoraId = 3;
    component.produtoId = 1;
    component.quantidade = 10;
    component.adicionarItem();
    expect(component.formValido()).toBe(false);
    component.fornecedoraId = 4;
    expect(component.formValido()).toBe(true);
    component.produtoId = 1;
    component.quantidade = 5;
    expect(component.itemValido()).toBe(false);
    expect(component.formValido()).toBe(false);
    component.produtoId = null;

    component.solicitar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/requisicoes' });
    expect(requisicao.request.body).toEqual({ solicitanteId: 3, fornecedoraId: 4, observacao: null, itens: [{ produtoId: 1, quantidade: 10 }] });
    requisicao.flush(REQUISICAO);
    responderLista();
    expect(component.itens).toEqual([]);
    expect(toast()).toContain('Almoxarifado');
  });

  it('deve atender com os lotes sugeridos e barrar o que passa do pedido', () => {
    component.abrirAtendimento(REQUISICAO);
    http.expectOne('/api/requisicoes/7/sugestao').flush([{ lote: lote(12, GAZE), quantidade: 8 }]);
    expect(component.parcial()).toBe(true);
    expect(component.problemaAtendimento()).toBe('');

    const sugeridos = component.lotes;
    component.lotes = [...sugeridos, { lote: lote(13, GAZE) as never, quantidade: 3, diasTratamento: null }];
    expect(component.problemaAtendimento()).toContain('Foram pedidos 10');
    component.lotes = [{ lote: lote(14, { id: 2, nome: 'Luva' }) as never, quantidade: 1, diasTratamento: null }];
    expect(component.problemaAtendimento()).toContain('Luva não foi pedido');

    component.lotes = sugeridos;
    component.atender();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/requisicoes/7/atendimento' });
    expect(requisicao.request.body).toEqual({ observacao: null, itens: [{ loteId: 12, quantidade: 8 }] });
    requisicao.flush(REQUISICAO);
    responderLista();
    expect(component.atendendo).toBeNull();
    expect(toast()).toContain('Posto');
  });
});
