import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { DiarioBordo } from '../../model/diario-bordo';
import { NovoAbastecimento } from '../../model/minhas-viagens';

@Injectable({ providedIn: 'root' })
export class DiarioBordoService {
  private http = inject(HttpClient);
  private abastecimentos = `${API_URL}/abastecimentos`;

  // Um veículo e um mês (aaaa-mm) por vez
  buscar(veiculoId: number, mes: string, motoristaId: number | null): Observable<DiarioBordo> {
    let params = new HttpParams().set('veiculoId', veiculoId).set('mes', mes);
    if (motoristaId) {
      params = params.set('motoristaId', motoristaId);
    }
    return this.http.get<DiarioBordo>(`${API_URL}/diario-bordo`, { params });
  }

  abastecer(dados: NovoAbastecimento & { veiculoId: number; motoristaId: number; quando: string }): Observable<unknown> {
    return this.http.post(this.abastecimentos, dados);
  }

  cancelarAbastecimento(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.abastecimentos}/${id}/cancelamento`, { motivo });
  }
}
