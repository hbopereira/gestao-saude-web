import { TestBed } from '@angular/core/testing';

import { RodapeComponent } from './rodape.component';

describe('RodapeComponent', () => {
  it('deve mostrar a empresa desenvolvedora e os contatos', async () => {
    await TestBed.configureTestingModule({ imports: [RodapeComponent] }).compileComponents();
    const fixture = TestBed.createComponent(RodapeComponent);
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Desenvolvido por A.Alberto Tech');
    expect(texto).toContain('68.952.978/0001-97');
    expect(fixture.nativeElement.querySelector('a[href="tel:+5543996084004"]')).not.toBeNull();
  });
});
