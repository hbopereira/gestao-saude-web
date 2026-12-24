import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { PrazoRisco, Risco } from '../../model/atendimento';

@Injectable({ providedIn: 'root' })
export class ConfiguracaoHospitalService {
  private http = inject(HttpClient);

  prazos(): Observable<PrazoRisco[]> {
    return this.http.get<PrazoRisco[]>(`${API_URL}/prazos-risco`);
  }

  alterarPrazo(risco: Risco, minutos: number): Observable<PrazoRisco> {
    return this.http.put<PrazoRisco>(`${API_URL}/prazos-risco/${risco}`, { minutos });
  }

  // Endereço da tela que fica aberta na TV, sem login
  enderecoTv(): Observable<string> {
    return this.http.get<{ chave: string }>(`${API_URL}/tv/chave`).pipe(map((r) => `/tv/${r.chave}`));
  }

  trocarEnderecoTv(): Observable<string> {
    return this.http.post<{ chave: string }>(`${API_URL}/tv/chave`, {}).pipe(map((r) => `/tv/${r.chave}`));
  }
}
