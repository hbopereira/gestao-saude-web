import { Directive, ElementRef, OnChanges, inject, input } from '@angular/core';

let proximoId = 0;

// Marca o campo que a API recusou e mostra o motivo embaixo; some quando a pessoa corrige.
// Uso: <input [appErroCampo]="campos['cnpj']" [(ngModel)]="...">
@Directive({
  selector: '[appErroCampo]',
  host: { '(input)': 'limpar()', '(change)': 'limpar()' },
})
export class ErroCampoDirective implements OnChanges {
  appErroCampo = input<string>();

  private campo: HTMLElement = inject(ElementRef).nativeElement;
  private aviso?: HTMLElement;

  ngOnChanges(): void {
    this.limpar();
    const mensagem = this.appErroCampo();
    if (!mensagem) {
      return;
    }
    this.aviso = document.createElement('div');
    this.aviso.id = `erro-campo-${proximoId++}`;
    this.aviso.className = 'erro-campo';
    this.aviso.textContent = mensagem;
    this.campo.after(this.aviso);
    // Classe própria: a is-invalid é das validações da tela, que têm outra mensagem
    this.campo.classList.add('campo-recusado');
    this.campo.setAttribute('aria-invalid', 'true');
    this.campo.setAttribute('aria-describedby', this.aviso.id);
  }

  limpar(): void {
    if (!this.aviso) {
      return;
    }
    this.aviso.remove();
    this.aviso = undefined;
    this.campo.classList.remove('campo-recusado');
    this.campo.removeAttribute('aria-invalid');
    this.campo.removeAttribute('aria-describedby');
  }
}
