import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { FiltroRelatorio, Relatorio } from '../../../model/relatorio';

@Injectable({ providedIn: 'root' })
export class RelatorioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/relatorios`;

  // Uma página por vez, para a tela
  pagina(filtro: FiltroRelatorio, pagina: number, tamanho: number): Observable<Relatorio> {
    const params = this.parametros(filtro).set('page', pagina).set('size', tamanho);
    return this.http.get<Relatorio>(`${this.url}/${filtro.tipo}/pagina`, { params });
  }

  // Inteiro, só na hora de imprimir
  gerar(filtro: FiltroRelatorio): Observable<Relatorio> {
    return this.http.get<Relatorio>(`${this.url}/${filtro.tipo}`, { params: this.parametros(filtro) });
  }

  excel(filtro: FiltroRelatorio): Observable<Blob> {
    return this.http.get(`${this.url}/${filtro.tipo}/excel`, { params: this.parametros(filtro), responseType: 'blob' });
  }

  private parametros(filtro: FiltroRelatorio): HttpParams {
    let params = new HttpParams().set('fim', filtro.fim);
    if (filtro.inicio) {
      params = params.set('inicio', filtro.inicio);
    }
    if (filtro.unidadeSaudeId) {
      params = params.set('unidadeSaudeId', filtro.unidadeSaudeId);
    }
    if (filtro.produtoId) {
      params = params.set('produtoId', filtro.produtoId);
    }
    return params;
  }
}
