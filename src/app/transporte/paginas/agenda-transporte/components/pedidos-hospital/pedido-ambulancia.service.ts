import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../../../constantes/api';
import { Pagina } from '../../../../../model/pagina';
import { PedidoAmbulancia } from '../../../../model/transporte';

@Injectable({ providedIn: 'root' })
export class PedidoAmbulanciaService {
  private http = inject(HttpClient);

  // Os urgentes primeiro
  listar(pagina: number, tamanho: number): Observable<Pagina<PedidoAmbulancia>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho);
    return this.http.get<Pagina<PedidoAmbulancia>>(`${API_URL}/pedidos-ambulancia`, { params });
  }
}
