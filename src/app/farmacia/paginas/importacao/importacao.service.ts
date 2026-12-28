import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { ConferenciaImportacao, ResultadoImportacao } from './model/importacao';

@Injectable({ providedIn: 'root' })
export class ImportacaoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/importacoes-estoque`;

  modelo(): Observable<Blob> {
    return this.http.get(`${this.url}/modelo`, { responseType: 'blob' });
  }

  // Não grava nada
  conferir(arquivo: File, unidadeSaudeId: number | null): Observable<ConferenciaImportacao> {
    return this.http.post<ConferenciaImportacao>(`${this.url}/conferencia`, this.dados(arquivo, unidadeSaudeId));
  }

  importar(arquivo: File, unidadeSaudeId: number | null): Observable<ResultadoImportacao> {
    return this.http.post<ResultadoImportacao>(this.url, this.dados(arquivo, unidadeSaudeId));
  }

  private dados(arquivo: File, unidadeSaudeId: number | null): FormData {
    const dados = new FormData();
    dados.append('arquivo', arquivo);
    if (unidadeSaudeId !== null) {
      dados.append('unidadeSaudeId', String(unidadeSaudeId));
    }
    return dados;
  }
}
