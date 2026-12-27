import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { AtenderRequisicaoComponent } from './components/atender-requisicao/atender-requisicao.component';
import { NovaRequisicaoComponent } from './components/nova-requisicao/nova-requisicao.component';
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
  let fixture: ComponentFixture<RequisicaoComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RequisicaoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RequisicaoComponent);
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
    const nova: NovaRequisicaoComponent = fixture.debugElement.query(By.directive(NovaRequisicaoComponent)).componentInstance;
    nova.produtos.buscar('', 0).subscribe();
    http.expectOne((r) => r.url === '/api/produtos/resumos').flush(pagina([GAZE]));
    nova.solicitanteId = 3;
    nova.fornecedoraId = 3;
    nova.produtoId = 1;
    nova.quantidade = 10;
    nova.adicionarItem();
    expect(nova.formValido()).toBe(false);
    nova.fornecedoraId = 4;
    expect(nova.formValido()).toBe(true);
    nova.produtoId = 1;
    nova.quantidade = 5;
    expect(nova.itemValido()).toBe(false);
    expect(nova.formValido()).toBe(false);
    nova.produtoId = null;

    nova.solicitar();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/requisicoes' });
    expect(requisicao.request.body).toEqual({ solicitanteId: 3, fornecedoraId: 4, observacao: null, itens: [{ produtoId: 1, quantidade: 10 }] });
    requisicao.flush(REQUISICAO);
    responderLista();
    expect(nova.itens).toEqual([]);
    expect(toast()).toContain('Almoxarifado');
  });

  it('deve atender com os lotes sugeridos e barrar o que passa do pedido', () => {
    component.abrirAtendimento(REQUISICAO);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const atendimento: AtenderRequisicaoComponent = fixture.debugElement.query(By.directive(AtenderRequisicaoComponent)).componentInstance;
    http.expectOne('/api/requisicoes/7/sugestao').flush([{ lote: lote(12, GAZE), quantidade: 8 }]);
    expect(atendimento.parcial()).toBe(true);
    expect(atendimento.problema()).toBe('');

    const sugeridos = atendimento.lotes;
    atendimento.lotes = [...sugeridos, { lote: lote(13, GAZE) as never, quantidade: 3, diasTratamento: null }];
    expect(atendimento.problema()).toContain('Foram pedidos 10');
    atendimento.lotes = [{ lote: lote(14, { id: 2, nome: 'Luva' }) as never, quantidade: 1, diasTratamento: null }];
    expect(atendimento.problema()).toContain('Luva não foi pedido');

    atendimento.lotes = sugeridos;
    atendimento.atender();
    const requisicao = http.expectOne({ method: 'POST', url: '/api/requisicoes/7/atendimento' });
    expect(requisicao.request.body).toEqual({ observacao: null, itens: [{ loteId: 12, quantidade: 8 }] });
    requisicao.flush(REQUISICAO);
    responderLista();
    expect(component.atendendo).toBeNull();
    expect(toast()).toContain('Posto');
  });
});
