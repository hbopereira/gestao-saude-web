import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Leito, LimiteSinal } from '../../model/internacao';

export interface Plantoes {
  dia: string;
  noite: string;
}

// O que o administrador define para a internação
@Injectable({ providedIn: 'root' })
export class ConfiguracaoInternacaoService {
  private http = inject(HttpClient);

  leitos(pagina: number, tamanho: number): Observable<Pagina<Leito>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho).append('sort', 'ativo,desc').append('sort', 'setor,asc').append('sort', 'nome,asc');
    return this.http.get<Pagina<Leito>>(`${API_URL}/leitos`, { params });
  }

  salvarLeito(leito: Leito): Observable<Leito> {
    const dados = { setor: leito.setor.trim(), nome: leito.nome.trim(), ativo: leito.ativo ?? true, versao: leito.versao };
    return leito.id ? this.http.put<Leito>(`${API_URL}/leitos/${leito.id}`, dados) : this.http.post<Leito>(`${API_URL}/leitos`, dados);
  }

  plantoes(): Observable<Plantoes> {
    return this.http.get<Plantoes>(`${API_URL}/configuracao-hospital/plantao`);
  }

  mudarPlantoes(plantoes: Plantoes): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/plantao`, plantoes);
  }

  limites(): Observable<LimiteSinal[]> {
    return this.http.get<LimiteSinal[]>(`${API_URL}/limites-sinais`);
  }

  mudarLimite({ id, minimo, maximo }: LimiteSinal): Observable<LimiteSinal> {
    return this.http.put<LimiteSinal>(`${API_URL}/limites-sinais/${id}`, { minimo, maximo });
  }
}
