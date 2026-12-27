import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { ToastService } from '../../../templates/toast/toast.service';
import { ContagemInventarioComponent } from './components/contagem-inventario/contagem-inventario.component';
import { FinalizarInventarioComponent } from './components/finalizar-inventario/finalizar-inventario.component';
import { InventarioComponent } from './inventario.component';

const pagina = (content: object[], totalPages = 1) => ({
  content, page: { size: 20, number: 0, totalElements: content.length, totalPages },
});
const INVENTARIO = {
  id: 5, status: 'ABERTO', dataAbertura: '2026-12-22T08:00:00', unidadeSaude: { nome: 'UBS' }, abertoPor: { nome: 'Ana' },
};
const ITEM = {
  id: 1, saldoSistema: null, quantidadeContada: null, diferenca: null,
  lote: { numero: 'A1', validade: '2090-01-01', produto: { nome: 'Gaze' } },
};

const toast = () => TestBed.inject(ToastService).mensagens().at(-1)?.texto;

describe('InventarioComponent', () => {
  let component: ContagemInventarioComponent;
  let fixture: ComponentFixture<InventarioComponent>;
  let http: HttpTestingController;
  const itens = () => http.expectOne((r) => r.url === '/api/inventarios/5/itens');
  const resumo = (contados: number, divergentes: number) =>
    http.expectOne('/api/inventarios/5/resumo').flush({ total: 30, contados, divergentes });
  const desenhar = () => {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  };
  const campo = () => fixture.nativeElement.querySelector('.contagem') as HTMLInputElement;
  const digitar = (valor: string) => {
    campo().value = valor;
    campo().dispatchEvent(new Event('change'));
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventarioComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InventarioComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/inventarios').flush(pagina([INVENTARIO]));
    fixture.componentInstance.escolher(INVENTARIO as never);
    desenhar();
    component = fixture.debugElement.query(By.directive(ContagemInventarioComponent)).componentInstance;
    itens().flush(pagina([ITEM], 2));
    resumo(0, 0);
    desenhar();
  });

  afterEach(() => http.verify());

  it('deve gravar a contagem e exigir justificativa só com diferença', () => {
    digitar('0');
    const requisicao = http.expectOne({ method: 'PUT', url: '/api/inventarios/5/itens/1' });
    expect(requisicao.request.body).toEqual({ quantidade: 0 });
    requisicao.flush({ ...ITEM, saldoSistema: 7, quantidadeContada: 0, diferenca: -7 });
    resumo(1, 1);
    desenhar();
    expect(fixture.nativeElement.textContent).toContain('-7');

    component.pedirConfirmacao('CONCLUIR');
    desenhar();
    const janela: FinalizarInventarioComponent = fixture.debugElement.query(By.directive(FinalizarInventarioComponent)).componentInstance;
    expect(janela.descricao()).toContain('ficam como estão: 29');
    const botao = () => fixture.nativeElement.querySelector('app-estorno .btn-danger') as HTMLButtonElement;
    expect(botao().disabled).toBe(true);
    component.resumo = { total: 30, contados: 1, divergentes: 0 };
    desenhar();
    expect(botao().disabled).toBe(false);
  });

  it('deve voltar o campo ao gravado quando o valor é inválido ou a gravação falha', () => {
    digitar('1.5');
    expect(campo().value).toBe('');
    expect(toast()).toContain('lote A1');
    digitar('3');
    http.expectOne('/api/inventarios/5/itens/1').flush({ detail: 'Falhou' }, { status: 409, statusText: 'Erro' });
    expect(campo().value).toBe('');
    expect(toast()).toContain('Falhou');
    expect(component.gravando.size).toBe(0);
  });

  it('em "A contar", avançar depois de contar não pode pular lotes', () => {
    component.situacao = 'A_CONTAR';
    digitar('3');
    http.expectOne('/api/inventarios/5/itens/1').flush({ ...ITEM, saldoSistema: 3, quantidadeContada: 3, diferenca: 0 });
    resumo(1, 0);
    component.mudarPagina(1);
    let r = itens();
    expect(r.request.params.get('page')).toBe('0');
    r.flush(pagina([ITEM], 2));
    component.mudarPagina(1);
    r = itens();
    expect(r.request.params.get('page')).toBe('1');
    r.flush(pagina([ITEM], 2));
  });
});
