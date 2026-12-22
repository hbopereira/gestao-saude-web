import { TestBed } from '@angular/core/testing';

import { EstornoComponent } from './estorno.component';

describe('EstornoComponent', () => {
  it('só confirma com motivo preenchido, sem espaços nas pontas', () => {
    TestBed.configureTestingModule({ imports: [EstornoComponent] });
    const fixture = TestBed.createComponent(EstornoComponent);
    fixture.componentRef.setInput('titulo', 'Estornar saída');
    fixture.componentRef.setInput('descricao', '5 de Dipirona');
    fixture.detectChanges();
    const motivos: string[] = [];
    fixture.componentInstance.confirmar.subscribe((m) => motivos.push(m));

    fixture.componentInstance.motivo = '   ';
    fixture.componentInstance.enviar();
    fixture.componentInstance.motivo = ' Lote errado ';
    fixture.componentInstance.enviar();
    expect(motivos).toEqual(['Lote errado']);
  });
});
