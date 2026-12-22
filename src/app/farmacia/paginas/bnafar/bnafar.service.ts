import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { ConferenciaBnafar, DadosLote } from '../../model/bnafar';

@Injectable({ providedIn: 'root' })
export class BnafarService {
  private http = inject(HttpClient);
  private url = `${API_URL}/bnafar/posicao-estoque`;

  conferir(data: string, pagina: number, tamanho: number): Observable<ConferenciaBnafar> {
    return this.http.get<ConferenciaBnafar>(`${this.url}/conferencia`, {
      params: { data, page: pagina, size: tamanho },
    });
  }

  // Conteúdo no formato do Ministério; a tela só entrega o arquivo
  gerar(data: string): Observable<object[]> {
    return this.http.get<object[]>(this.url, { params: { data } });
  }

  completarLote(id: number, dados: DadosLote): Observable<void> {
    return this.http.put<void>(`${API_URL}/lotes/${id}/dados`, dados);
  }
}
