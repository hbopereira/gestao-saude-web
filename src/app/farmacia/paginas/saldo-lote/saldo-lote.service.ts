import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Lote } from '../../model/lote';
import { Pagina } from '../../../model/pagina';

// O saldo só é consultado; muda apenas por entrada ou saída
@Injectable({ providedIn: 'root' })
export class SaldoLoteService {
  private http = inject(HttpClient);
  private url = `${API_URL}/lotes`;

  listar(pagina: number, tamanho: number, produtoId: number | null, unidadeSaudeId: number | null,
    comSaldo = false, comSatelites = false): Observable<Pagina<Lote>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'validade,asc');
    if (produtoId) {
      params = params.set('produtoId', produtoId);
    }
    if (unidadeSaudeId) {
      params = params.set('unidadeSaudeId', unidadeSaudeId);
      if (comSatelites) {
        params = params.set('comSatelites', true);
      }
    }
    if (comSaldo) {
      params = params.set('comSaldo', true);
    }
    return this.http.get<Pagina<Lote>>(this.url, { params });
  }
}
