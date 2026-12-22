import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { EntradaEstoque } from '../../model/entrada-estoque';
import { NotaFiscal, NovaNotaFiscal } from '../../model/nota-fiscal';
import { Pagina } from '../../../model/pagina';

@Injectable({ providedIn: 'root' })
export class NotaFiscalService {
  private http = inject(HttpClient);
  private url = `${API_URL}/notas-fiscais`;

  listar(pagina: number, tamanho: number, fornecedorId: number | null, numero: string): Observable<Pagina<NotaFiscal>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataRegistro,desc');
    if (fornecedorId) {
      params = params.set('fornecedorId', fornecedorId);
    }
    if (numero.trim()) {
      params = params.set('numero', numero.trim());
    }
    return this.http.get<Pagina<NotaFiscal>>(this.url, { params });
  }

  // Só quando o usuário abre a nota, uma página por vez
  itens(id: number, pagina: number, tamanho: number): Observable<Pagina<EntradaEstoque>> {
    return this.http.get<Pagina<EntradaEstoque>>(`${this.url}/${id}/itens`, { params: { page: pagina, size: tamanho } });
  }

  registrar(nota: NovaNotaFiscal): Observable<NotaFiscal> {
    return this.http.post<NotaFiscal>(this.url, nota);
  }

  estornar(id: number, motivo: string): Observable<NotaFiscal> {
    return this.http.post<NotaFiscal>(`${this.url}/${id}/estorno`, { motivo });
  }
}
