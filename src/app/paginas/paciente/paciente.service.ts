import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../constantes/api';
import { ItemPaciente, Paciente, PacienteResumo } from '../../model/paciente';
import { Pagina } from '../../model/pagina';

@Injectable({ providedIn: 'root' })
export class PacienteService {
  private http = inject(HttpClient);
  private url = `${API_URL}/pacientes`;

  // Uma página por vez; busca filtra no servidor e ativo=true traz só os ativos
  listar(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<ItemPaciente>> {
    return this.buscarPagina(this.url, pagina, tamanho, busca, ativo);
  }

  // Para as listas de escolha das outras telas
  listarResumos(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<PacienteResumo>> {
    return this.buscarPagina(`${this.url}/resumos`, pagina, tamanho, busca, ativo);
  }

  buscarResumo(id: number): Observable<PacienteResumo> {
    return this.http.get<PacienteResumo>(`${this.url}/resumos/${id}`);
  }

  buscarPorId(id: number): Observable<Paciente> {
    return this.http.get<Paciente>(`${this.url}/${id}`);
  }

  salvar(paciente: Paciente): Observable<Paciente> {
    return this.http.post<Paciente>(this.url, paciente);
  }

  atualizar(id: number, paciente: Paciente): Observable<Paciente> {
    return this.http.put<Paciente>(`${this.url}/${id}`, paciente);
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
