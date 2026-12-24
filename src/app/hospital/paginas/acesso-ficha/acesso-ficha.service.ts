import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { AcessoFicha } from '../../model/atendimento';

@Injectable({ providedIn: 'root' })
export class AcessoFichaService {
  private http = inject(HttpClient);

  listar(pagina: number, tamanho: number, pacienteId: number | null): Observable<Pagina<AcessoFicha>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    if (pacienteId) {
      params = params.set('pacienteId', pacienteId);
    }
    return this.http.get<Pagina<AcessoFicha>>(`${API_URL}/acessos-ficha`, { params });
  }
}
