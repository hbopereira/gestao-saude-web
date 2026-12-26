import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Atestado, Comparecimento, DocumentoImpresso, Encaminhamento, ItemDocumento } from '../../model/documento';

@Injectable({ providedIn: 'root' })
export class DocumentoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/documentos`;

  listar(atendimentoId: number, pagina: number, tamanho: number): Observable<Pagina<ItemDocumento>> {
    const params = new HttpParams().set('atendimentoId', atendimentoId).set('page', pagina).set('size', tamanho);
    return this.http.get<Pagina<ItemDocumento>>(this.url, { params });
  }

  emitirAtestado(dados: Atestado): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.url}/atestados`, dados);
  }

  emitirEncaminhamento(dados: Encaminhamento): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.url}/encaminhamentos`, dados);
  }

  emitirComparecimento(dados: Comparecimento): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.url}/comparecimentos`, dados);
  }

  // A recepção só abre o comparecimento, por um endereço próprio
  imprimir(id: number, comparecimento: boolean): Observable<DocumentoImpresso> {
    return this.http.get<DocumentoImpresso>(`${this.url}/${comparecimento ? 'comparecimentos/' : ''}${id}`);
  }

  anular(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/anulacao`, { motivo });
  }
}
