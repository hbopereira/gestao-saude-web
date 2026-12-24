import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';

import { Pagina } from '../../model/pagina';
import { textoErro } from '../../util/erros';

// Estado de uma lista paginada, para a tela que tem mais de uma
export class ListaPaginada<T> {
  itens: T[] = [];
  pagina = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  private busca?: Subscription;

  constructor(private buscar: (pagina: number, tamanho: number) => Observable<Pagina<T>>, private tamanho = 10) {}

  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.buscar(this.pagina, this.tamanho).subscribe({
      next: (r) => {
        this.itens = r.content;
        this.totalPaginas = r.page.totalPages;
        this.totalRegistros = r.page.totalElements;
        this.carregando = false;
        this.erro = '';
        // A última página esvaziou enquanto a pessoa estava nela
        if (this.itens.length === 0 && this.pagina > 0) {
          this.ir(Math.max(0, this.totalPaginas - 1));
        }
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  ir(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  parar(): void {
    this.busca?.unsubscribe();
  }
}
