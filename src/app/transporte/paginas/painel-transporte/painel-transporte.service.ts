import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { PainelTransporte } from '../../model/painel-transporte';

@Injectable({ providedIn: 'root' })
export class PainelTransporteService {
  private http = inject(HttpClient);

  buscar(): Observable<PainelTransporte> {
    return this.http.get<PainelTransporte>(`${API_URL}/painel/transporte`);
  }
}
