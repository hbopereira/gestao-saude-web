import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { CelularMotorista, PontoCaminho, VeiculoNoMapa } from '../../model/rastreamento';

@Injectable({ providedIn: 'root' })
export class RastreamentoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/rastreamento`;

  emViagem(): Observable<VeiculoNoMapa[]> {
    return this.http.get<VeiculoNoMapa[]>(`${this.url}/viagens`);
  }

  // Só os pontos que chegaram depois do id informado
  caminho(viagemId: number, aposId: number): Observable<PontoCaminho[]> {
    return this.http.get<PontoCaminho[]>(`${this.url}/viagens/${viagemId}/caminho`, { params: { aposId } });
  }

  celular(motoristaId: number): Observable<CelularMotorista> {
    return this.http.get<CelularMotorista>(`${this.url}/motoristas/${motoristaId}`);
  }

  trocarCodigo(motoristaId: number): Observable<CelularMotorista> {
    return this.http.post<CelularMotorista>(`${this.url}/motoristas/${motoristaId}/codigo`, null);
  }
}
