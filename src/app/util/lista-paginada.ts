import { DestroyRef, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription } from 'rxjs';

import { Pagina } from '../model/pagina';
import { textoErro } from './erros';

// Igual em todas as telas que têm paginação
export const REGISTROS_POR_PAGINA = 10;
const ESPERA_DIGITAR = 300;

interface Avisos {
  aoCarregar?: () => void;
  // Além de ficar em `erro`, para a tela que avisa de outro jeito
  aoFalhar?: (erro: string) => void;
}

// Lista paginada de uma tela: itens, página, busca e erro. Criar como campo do componente,
// porque ela para sozinha quando a tela fecha
export class ListaPaginada<T> {
  itens: T[] = [];
  pagina = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  private busca?: Subscription;
  private espera?: ReturnType<typeof setTimeout>;

  constructor(
    private buscar: (pagina: number, tamanho: number) => Observable<Pagina<T>>,
    private avisos: Avisos = {},
  ) {
    inject(DestroyRef).onDestroy(() => this.parar());
  }

  // Repete a página atual. Se outra consulta estiver no ar, vale só a última
  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.buscar(this.pagina, REGISTROS_POR_PAGINA).subscribe({
      next: (r) => {
        this.itens = r.content;
        this.totalPaginas = r.page.totalPages;
        this.totalRegistros = r.page.totalElements;
        this.carregando = false;
        this.erro = '';
        // A página em que a pessoa estava deixou de existir
        if (this.pagina > 0 && this.pagina >= this.totalPaginas) {
          this.ir(Math.max(0, this.totalPaginas - 1));
          return;
        }
        this.avisos.aoCarregar?.();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
        this.avisos.aoFalhar?.(this.erro);
      },
    });
  }

  ir(pagina: number): void {
    clearTimeout(this.espera);
    this.pagina = pagina;
    this.carregando = true;
    this.carregar();
  }

  // Espera a pessoa parar de digitar e volta para a primeira página
  pesquisar(): void {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.ir(0), ESPERA_DIGITAR);
  }

  limpar(): void {
    this.parar();
    this.itens = [];
    this.pagina = 0;
    this.totalPaginas = 0;
    this.totalRegistros = 0;
    this.carregando = false;
    this.erro = '';
  }

  parar(): void {
    clearTimeout(this.espera);
    this.busca?.unsubscribe();
  }
}
