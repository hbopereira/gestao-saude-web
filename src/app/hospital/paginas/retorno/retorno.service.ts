import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { ItemRetorno, LocalRetorno, Posto, ResultadoRetorno } from '../../model/alta';

export interface RegistroRetorno {
  resultado: ResultadoRetorno;
  novaData: string | null;
  observacao: string | null;
}

@Injectable({ providedIn: 'root' })
export class RetornoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/retornos`;

  postos(busca: string, pagina: number): Observable<Pagina<Posto>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('busca', busca.trim());
    return this.http.get<Pagina<Posto>>(`${this.url}/postos`, { params });
  }

  // Sem os concluídos, a data mais antiga vem primeiro
  listar(local: LocalRetorno, concluidos: boolean, unidadeSaudeId: number | null, pagina: number,
    tamanho: number): Observable<Pagina<ItemRetorno>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('concluidos', concluidos);
    if (unidadeSaudeId) {
      params = params.set('unidadeSaudeId', unidadeSaudeId);
    }
    return this.http.get<Pagina<ItemRetorno>>(`${this.url}/${local}`, { params });
  }

  registrar(local: LocalRetorno, id: number, registro: RegistroRetorno): Observable<void> {
    return this.http.post<void>(`${this.url}/${local}/${id}/registro`, registro);
  }
}
