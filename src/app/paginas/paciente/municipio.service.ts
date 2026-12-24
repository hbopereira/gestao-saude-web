import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../constantes/api';
import { Municipio } from '../../model/municipio';
import { Pagina } from '../../model/pagina';

@Injectable({ providedIn: 'root' })
export class MunicipioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/municipios`;

  listar(busca: string, pagina: number): Observable<Pagina<Municipio>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('busca', busca.trim());
    return this.http.get<Pagina<Municipio>>(this.url, { params });
  }

  buscarPorId(id: number): Observable<Municipio> {
    return this.http.get<Municipio>(`${this.url}/${id}`);
  }
}
