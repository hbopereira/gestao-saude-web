import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../constantes/api';
import { FiltroHistorico, ItemHistorico } from '../../model/historico';
import { Pagina } from '../../model/pagina';

@Injectable({ providedIn: 'root' })
export class HistoricoService {
  private http = inject(HttpClient);

  listar(pagina: number, tamanho: number, filtro: FiltroHistorico): Observable<Pagina<ItemHistorico>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    for (const [nome, valor] of Object.entries(filtro)) {
      if (valor) {
        params = params.set(nome, String(valor).trim());
      }
    }
    return this.http.get<Pagina<ItemHistorico>>(`${API_URL}/historico-cadastros`, { params });
  }
}
