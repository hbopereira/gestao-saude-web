import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { PainelFarmacia } from '../../model/painel-farmacia';

@Injectable({ providedIn: 'root' })
export class PainelFarmaciaService {
  private http = inject(HttpClient);

  buscar(): Observable<PainelFarmacia> {
    return this.http.get<PainelFarmacia>(`${API_URL}/painel/farmacia`);
  }
}
