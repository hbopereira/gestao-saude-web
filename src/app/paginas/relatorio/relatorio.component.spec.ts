import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RELATORIOS } from '../../constantes/relatorios';
import { RelatorioComponent } from './relatorio.component';

describe('RelatorioComponent', () => {
  let component: RelatorioComponent;
  let fixture: ComponentFixture<RelatorioComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RelatorioComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RelatorioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const escolher = (valor: string) => {
    component.tipo = RELATORIOS.find((r) => r.valor === valor)!;
    component.mudarTipo();
  };

  it('livro de controlados exige unidade, medicamento e período', () => {
    escolher('LIVRO_CONTROLADOS');
    expect(component.formValido()).toBe(false);
    component.unidadeSaudeId = 3;
    component.produtoId = 7;
    expect(component.formValido()).toBe(true);
    component.inicio = '2999-01-01';
    expect(component.formValido()).toBe(false);
  });

  it('deve gerar, formatar os valores e baixar o Excel com os mesmos filtros', () => {
    component.gerar();
    const requisicao = http.expectOne((r) => r.url === '/api/relatorios/ESTOQUE');
    expect(requisicao.request.params.has('inicio')).toBe(false);
    expect(requisicao.request.params.get('fim')).toBe(component.fim);
    requisicao.flush({
      titulo: 'Posição de estoque', filtros: ['Unidade: todas'],
      colunas: [{ titulo: 'Produto', tipo: 'TEXTO' }, { titulo: 'Validade', tipo: 'DATA' }, { titulo: 'Valor', tipo: 'VALOR' }],
      linhas: [['Dipirona', '2030-12-31', null]], totais: ['Total', null, 0],
    });
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const texto = fixture.nativeElement.querySelector('section').textContent;
    expect(texto).toContain('31/12/2030');
    expect(texto).toContain('Total');

    component.baixarExcel();
    const excel = http.expectOne((r) => r.url === '/api/relatorios/ESTOQUE/excel');
    expect(excel.request.params.get('fim')).toBe(component.fim);
    excel.flush(new Blob(), { status: 500, statusText: 'Erro' });
    expect(component.erro).toContain('Excel');
  });

  it('mudar o filtro tira da tela o relatório antigo', () => {
    component.gerar();
    http.expectOne((r) => r.url === '/api/relatorios/ESTOQUE').flush({ titulo: 'x', filtros: [], colunas: [], linhas: [], totais: null });
    expect(component.relatorio).not.toBeNull();
    component.mudarFiltro();
    expect(component.relatorio).toBeNull();
  });
});
