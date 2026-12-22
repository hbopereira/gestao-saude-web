import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { NovaRequisicao, Requisicao, SugestaoLote } from '../../model/requisicao';

@Injectable({ providedIn: 'root' })
export class RequisicaoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/requisicoes`;

  // A unidade filtra tanto quem pede quanto quem atende
  listar(pagina: number, tamanho: number, status: string, unidadeSaudeId: number | null): Observable<Pagina<Requisicao>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataRequisicao,desc');
    if (status) {
      params = params.set('status', status);
    }
    if (unidadeSaudeId) {
      params = params.set('unidadeSaudeId', unidadeSaudeId);
    }
    return this.http.get<Pagina<Requisicao>>(this.url, { params });
  }

  solicitar(requisicao: NovaRequisicao): Observable<Requisicao> {
    return this.http.post<Requisicao>(this.url, requisicao);
  }

  // Lotes de quem atende, do que vence primeiro ao último
  sugerir(id: number): Observable<SugestaoLote[]> {
    return this.http.get<SugestaoLote[]>(`${this.url}/${id}/sugestao`);
  }

  atender(id: number, observacao: string | null, itens: { loteId: number; quantidade: number }[]): Observable<Requisicao> {
    return this.http.post<Requisicao>(`${this.url}/${id}/atendimento`, { observacao, itens });
  }

  cancelar(id: number, motivo: string): Observable<Requisicao> {
    return this.http.post<Requisicao>(`${this.url}/${id}/cancelamento`, { motivo });
  }
}
