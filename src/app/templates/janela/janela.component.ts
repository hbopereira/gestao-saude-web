import { Component, ElementRef, HostListener, afterNextRender, input, output, viewChild } from '@angular/core';
import { NgClass, NgIf } from '@angular/common';

let quantas = 0;

// Janela sobre a tela, com título e botão de fechar. O conteúdo vai dentro dela e os botões em
// <div class="modal-footer">. Quando os campos são um formulário, o <form> fica em volta da janela
@Component({
  selector: 'app-janela',
  imports: [NgClass, NgIf],
  templateUrl: './janela.component.html',
})
export class JanelaComponent {
  titulo = input.required<string>();
  icone = input('');
  larga = input(false);
  // Corpo comprido rola dentro da janela, com os botões sempre à vista
  rolagem = input(true);
  // Enquanto salva não dá para fechar
  salvando = input(false);
  // Desligar quando há muito preenchido, para não perder tudo por engano
  fecharComEsc = input(true);

  fechada = output<void>();

  idTitulo = `tituloJanela${++quantas}`;
  private janela = viewChild.required<ElementRef<HTMLElement>>('janela');

  constructor() {
    // Quem abriu pode ter posto o foco em um campo; senão fica na janela, e não no botão atrás dela
    afterNextRender(() => {
      const janela = this.janela().nativeElement;
      if (!janela.contains(document.activeElement)) {
        janela.focus();
      }
    });
  }

  fechar(): void {
    if (!this.salvando()) {
      this.fechada.emit();
    }
  }

  @HostListener('document:keydown.escape')
  esc(): void {
    if (this.fecharComEsc()) {
      this.fechar();
    }
  }
}
