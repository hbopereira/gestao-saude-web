import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Fornecedor, FornecedorResumo } from '../../model/fornecedor';
import { Pagina } from '../../../model/pagina';

@Injectable({ providedIn: 'root' })
export class FornecedorService {
  private http = inject(HttpClient);
  private url = `${API_URL}/fornecedores`;

  // Uma página por vez; busca filtra no servidor e ativo=true traz só os ativos
  listar(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<Fornecedor>> {
    return this.buscarPagina(this.url, pagina, tamanho, busca, ativo);
  }

  // Para as listas de escolha das outras telas
  listarResumos(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<FornecedorResumo>> {
    return this.buscarPagina(`${this.url}/resumos`, pagina, tamanho, busca, ativo);
  }

  salvar(fornecedor: Fornecedor): Observable<Fornecedor> {
    return this.http.post<Fornecedor>(this.url, fornecedor);
  }

  atualizar(id: number, fornecedor: Fornecedor): Observable<Fornecedor> {
    return this.http.put<Fornecedor>(`${this.url}/${id}`, fornecedor);
  }

  // A API não apaga: apenas inativa
  inativar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private buscarPagina<T>(url: string, pagina: number, tamanho: number, busca: string, ativo?: boolean): Observable<Pagina<T>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'razaoSocial,asc');
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    if (ativo !== undefined) {
      params = params.set('ativo', ativo);
    }
    return this.http.get<Pagina<T>>(url, { params });
  }
}
