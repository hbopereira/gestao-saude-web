import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Veiculo, VeiculoResumo } from '../../model/transporte';

@Injectable({ providedIn: 'root' })
export class VeiculoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/veiculos`;

  // Uma página por vez; busca filtra no servidor e ativo=true traz só os ativos
  listar(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<Veiculo>> {
    return this.buscarPagina(this.url, pagina, tamanho, busca, ativo);
  }

  // Para as listas de escolha das outras telas
  listarResumos(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<VeiculoResumo>> {
    return this.buscarPagina(`${this.url}/resumos`, pagina, tamanho, busca, ativo);
  }

  buscarResumo(id: number): Observable<VeiculoResumo> {
    return this.http.get<VeiculoResumo>(`${this.url}/resumos/${id}`);
  }

  buscarPorId(id: number): Observable<Veiculo> {
    return this.http.get<Veiculo>(`${this.url}/${id}`);
  }

  salvar(veiculo: Veiculo): Observable<Veiculo> {
    return this.http.post<Veiculo>(this.url, veiculo);
  }

  atualizar(id: number, veiculo: Veiculo): Observable<Veiculo> {
    return this.http.put<Veiculo>(`${this.url}/${id}`, veiculo);
  }

  // A API não apaga: apenas inativa
  inativar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private buscarPagina<T>(url: string, pagina: number, tamanho: number, busca: string, ativo?: boolean): Observable<Pagina<T>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).append('sort', 'modelo,asc')
      .append('sort', 'id,asc');
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    if (ativo !== undefined) {
      params = params.set('ativo', ativo);
    }
    return this.http.get<Pagina<T>>(url, { params });
  }
}
