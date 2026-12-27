import { Observable, tap } from 'rxjs';
import { inject } from '@angular/core';

import { Pagina } from '../../model/pagina';
import { ProdutoResumo } from '../model/produto';
import { ProdutoService } from '../paginas/produto/produto.service';

export function nomeProduto(p: { nome: string; concentracao: string | null }): string {
  return [p.nome, p.concentracao].filter(Boolean).join(' ');
}

// Busca do campo de produto que guarda os que já apareceram, para montar a lista com o nome
// do escolhido. Criar como campo do componente
export class BuscaProdutos {
  private produtoService = inject(ProdutoService);
  private vistos = new Map<number, ProdutoResumo>();

  buscar = (texto: string, pagina: number): Observable<Pagina<ProdutoResumo>> =>
    this.produtoService.listarResumos(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((p) => this.guardar(p))));

  guardar(produto: ProdutoResumo): void {
    this.vistos.set(produto.id, produto);
  }

  escolhido(id: number): ProdutoResumo {
    return this.vistos.get(id)!;
  }
}
