import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Indicadores } from '../../model/indicadores';

@Injectable({ providedIn: 'root' })
export class IndicadoresService {
  private http = inject(HttpClient);

  doMes(mes: string): Observable<Indicadores> {
    return this.http.get<Indicadores>(`${API_URL}/indicadores-hospital`, { params: { mes } });
  }
}
