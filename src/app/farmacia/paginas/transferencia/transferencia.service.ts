import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { NovaTransferencia, Transferencia } from '../../model/transferencia';

@Injectable({ providedIn: 'root' })
export class TransferenciaService {
  private http = inject(HttpClient);
  private url = `${API_URL}/transferencias`;

  // A unidade filtra tanto pela origem quanto pelo destino
  listar(pagina: number, tamanho: number, status: string, unidadeSaudeId: number | null): Observable<Pagina<Transferencia>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataEnvio,desc');
    if (status) {
      params = params.set('status', status);
    }
    if (unidadeSaudeId) {
      params = params.set('unidadeSaudeId', unidadeSaudeId);
    }
    return this.http.get<Pagina<Transferencia>>(this.url, { params });
  }

  enviar(transferencia: NovaTransferencia): Observable<Transferencia> {
    return this.http.post<Transferencia>(this.url, transferencia);
  }

  receber(id: number): Observable<Transferencia> {
    return this.http.post<Transferencia>(`${this.url}/${id}/recebimento`, null);
  }

  cancelar(id: number, motivo: string): Observable<Transferencia> {
    return this.http.post<Transferencia>(`${this.url}/${id}/cancelamento`, { motivo });
  }
}
