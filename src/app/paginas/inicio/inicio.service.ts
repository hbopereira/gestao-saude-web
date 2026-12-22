import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../constantes/api';
import { PainelFarmacia, PainelTransporte } from '../../model/painel';

// Um endpoint por módulo; o Hospital entra aqui quando for implantado
@Injectable({ providedIn: 'root' })
export class InicioService {
  private http = inject(HttpClient);

  farmacia(): Observable<PainelFarmacia> {
    return this.http.get<PainelFarmacia>(`${API_URL}/painel/farmacia`);
  }

  transporte(): Observable<PainelTransporte> {
    return this.http.get<PainelTransporte>(`${API_URL}/painel/transporte`);
  }
}
