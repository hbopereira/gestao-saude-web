import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { FiltroUnidade, UnidadeSaude, UnidadeSaudeResumo } from '../../model/unidade-saude';

@Injectable({ providedIn: 'root' })
export class UnidadeSaudeService {
  private http = inject(HttpClient);
  private url = `${API_URL}/unidades-saude`;

  // Uma página por vez; busca filtra no servidor e ativo=true traz só os ativos
  listar(pagina: number, tamanho: number, busca = '', ativo?: boolean): Observable<Pagina<UnidadeSaude>> {
    return this.buscarPagina(this.url, pagina, tamanho, busca, ativo);
  }

  // Para as listas de escolha das outras telas
  listarResumos(pagina: number, tamanho: number, busca = '', ativo?: boolean, filtro: FiltroUnidade = {}): Observable<Pagina<UnidadeSaudeResumo>> {
    return this.buscarPagina(`${this.url}/resumos`, pagina, tamanho, busca, ativo, filtro);
  }

  private propria?: { id: number; consulta: Observable<UnidadeSaudeResumo> };

  // Com o nome, para mostrar. Quase toda tela precisa da unidade do usuário: pede uma vez só
  buscarPropria(id: number): Observable<UnidadeSaudeResumo> {
    if (this.propria?.id !== id) {
      this.propria = { id, consulta: this.buscarResumo(id).pipe(
        // Se falhar, a próxima tela tenta de novo
        tap({ error: () => (this.propria = undefined) }),
        shareReplay(1),
      ) };
    }
    return this.propria.consulta;
  }

  buscarResumo(id: number): Observable<UnidadeSaudeResumo> {
    return this.http.get<UnidadeSaudeResumo>(`${this.url}/${id}`);
  }

  salvar(unidade: UnidadeSaude): Observable<UnidadeSaude> {
    return this.http.post<UnidadeSaude>(this.url, unidade);
  }

  atualizar(id: number, unidade: UnidadeSaude): Observable<UnidadeSaude> {
    return this.http.put<UnidadeSaude>(`${this.url}/${id}`, unidade);
  }

  // A API não apaga: apenas inativa
  inativar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private buscarPagina<T>(url: string, pagina: number, tamanho: number, busca: string, ativo?: boolean,
    filtro: FiltroUnidade = {}): Observable<Pagina<T>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'nome,asc');
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    if (ativo !== undefined) {
      params = params.set('ativo', ativo);
    }
    if (filtro.satelites !== undefined) {
      params = params.set('satelites', filtro.satelites);
    }
    if (filtro.daUnidade !== undefined) {
      params = params.set('daUnidade', filtro.daUnidade);
    }
    return this.http.get<Pagina<T>>(url, { params });
  }
}
