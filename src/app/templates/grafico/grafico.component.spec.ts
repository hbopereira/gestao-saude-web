import { TestBed } from '@angular/core/testing';

import { quebrarRotulo } from './dados-grafico';
import { GraficoComponent } from './grafico.component';

describe('GraficoComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GraficoComponent] }).compileComponents();
  });

  it('mostra aviso quando não há dados', () => {
    const fixture = TestBed.createComponent(GraficoComponent);
    fixture.componentRef.setInput('titulo', 'Saídas');
    fixture.componentRef.setInput('rotulos', ['Jan']);
    fixture.componentRef.setInput('series', [{ nome: 'Qtd', valores: [0] }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sem dados no período');
  });

  it('põe o nome comprido em duas linhas, sem cortar palavra', () => {
    expect(quebrarRotulo('A90 Dengue')).toBe('A90 Dengue');
    expect(quebrarRotulo('J06 Infecção respiratória alta')).toEqual(['J06 Infecção', 'respiratória alta']);
    expect(quebrarRotulo('Hidroclorotiazidacomprimido')).toBe('Hidroclorotiazidacomprimido');
  });

  it('mostra os mesmos dados em tabela', () => {
    const fixture = TestBed.createComponent(GraficoComponent);
    fixture.componentRef.setInput('titulo', 'Movimentação');
    fixture.componentRef.setInput('rotulos', ['nov/26', 'dez/26']);
    fixture.componentRef.setInput('series', [
      { nome: 'Entradas', valores: [10, 1200] },
      { nome: 'Saídas', valores: [4, 85] },
    ]);
    fixture.detectChanges();

    fixture.componentInstance.alternarTabela();
    fixture.detectChanges();
    const linhas = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((tr: Element) =>
      [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()).join(' '));
    expect(linhas).toEqual(['nov/26 10 4', 'dez/26 1.200 85']);
  });
});
