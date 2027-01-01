import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { PainelHospital } from './model/painel-hospital';

@Injectable({ providedIn: 'root' })
export class PainelHospitalService {
  private http = inject(HttpClient);

  buscar(): Observable<PainelHospital> {
    return this.http.get<PainelHospital>(`${API_URL}/painel/hospital`);
  }
}
