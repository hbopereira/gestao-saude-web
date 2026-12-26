import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { InternadoVisita, NovaVisita, RegrasVisita, Visita } from '../../model/visita';

@Injectable({ providedIn: 'root' })
export class VisitaService {
  private http = inject(HttpClient);
  private url = `${API_URL}/visitas`;

  internados(pagina: number, tamanho: number): Observable<Pagina<InternadoVisita>> {
    return this.pagina('internados', pagina, tamanho);
  }

  presentes(pagina: number, tamanho: number): Observable<Pagina<Visita>> {
    return this.pagina('presentes', pagina, tamanho);
  }

  sairam(desde: string, pagina: number, tamanho: number): Observable<Pagina<Visita>> {
    return this.pagina('saidas', pagina, tamanho, new HttpParams().set('desde', desde));
  }

  entrar(visita: NovaVisita): Observable<void> {
    return this.http.post<void>(this.url, visita);
  }

  sair(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/saida`, {});
  }

  // Em branco, apaga o aviso
  avisar(internacaoId: number, aviso: string): Observable<void> {
    return this.http.put<void>(`${this.url}/internados/${internacaoId}/aviso`, { aviso });
  }

  regras(): Observable<RegrasVisita> {
    return this.http.get<RegrasVisita>(`${this.url}/regras`);
  }

  // Só o administrador
  mudarRegras(regras: RegrasVisita): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/visitas`, regras);
  }

  private pagina<T>(caminho: string, pagina: number, tamanho: number, params = new HttpParams()): Observable<Pagina<T>> {
    return this.http.get<Pagina<T>>(`${this.url}/${caminho}`, { params: params.set('page', pagina).set('size', tamanho) });
  }
}
