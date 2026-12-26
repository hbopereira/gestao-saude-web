import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Motorista, MotoristaResumo } from '../../model/transporte';

@Injectable({ providedIn: 'root' })
export class MotoristaService {
  private http = inject(HttpClient);
  private url = `${API_URL}/motoristas`;

  // Uma página por vez; busca filtra no servidor e ativo=true traz só os ativos
  listar(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<Motorista>> {
    return this.buscarPagina(this.url, pagina, tamanho, busca, ativo);
  }

  // Para as listas de escolha das outras telas
  listarResumos(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<MotoristaResumo>> {
    return this.buscarPagina(`${this.url}/resumos`, pagina, tamanho, busca, ativo);
  }

  buscarResumo(id: number): Observable<MotoristaResumo> {
    return this.http.get<MotoristaResumo>(`${this.url}/resumos/${id}`);
  }

  buscarPorId(id: number): Observable<Motorista> {
    return this.http.get<Motorista>(`${this.url}/${id}`);
  }

  salvar(motorista: Motorista): Observable<Motorista> {
    return this.http.post<Motorista>(this.url, motorista);
  }

  atualizar(id: number, motorista: Motorista): Observable<Motorista> {
    return this.http.put<Motorista>(`${this.url}/${id}`, motorista);
  }

  // A API não apaga: apenas inativa
  inativar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private buscarPagina<T>(url: string, pagina: number, tamanho: number, busca: string, ativo?: boolean): Observable<Pagina<T>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'nome,asc');
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    if (ativo !== undefined) {
      params = params.set('ativo', ativo);
    }
    return this.http.get<Pagina<T>>(url, { params });
  }
}
