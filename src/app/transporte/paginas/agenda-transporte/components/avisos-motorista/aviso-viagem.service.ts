import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../../../constantes/api';
import { Pagina } from '../../../../../model/pagina';
import { AvisoViagem } from '../../../../model/minhas-viagens';

@Injectable({ providedIn: 'root' })
export class AvisoViagemService {
  private http = inject(HttpClient);
  private url = `${API_URL}/avisos-viagem`;

  // Os que ninguém viu ainda, do mais novo para o mais antigo
  listar(pagina: number, tamanho: number): Observable<Pagina<AvisoViagem>> {
    return this.http.get<Pagina<AvisoViagem>>(this.url, { params: { page: pagina, size: tamanho } });
  }

  ciente(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/ciente`, null);
  }
}
