import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { LoteDisponivel, Medicacao, Medicamento, StatusMedicacao } from '../../model/medicacao';

export interface FiltroMedicacao {
  atendimentoId?: number;
  status?: StatusMedicacao[];
  // Prescritas a partir deste dia
  desde?: string;
}

@Injectable({ providedIn: 'root' })
export class MedicacaoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/medicacoes`;

  listar(pagina: number, tamanho: number, filtro: FiltroMedicacao): Observable<Pagina<Medicacao>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    if (filtro.atendimentoId) {
      params = params.set('atendimentoId', filtro.atendimentoId);
    }
    if (filtro.status) {
      params = params.set('status', filtro.status.join(','));
    }
    if (filtro.desde) {
      params = params.set('desde', filtro.desde);
    }
    return this.http.get<Pagina<Medicacao>>(this.url, { params });
  }

  medicamentos(busca: string, pagina: number): Observable<Pagina<Medicamento>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('busca', busca.trim());
    return this.http.get<Pagina<Medicamento>>(`${this.url}/medicamentos`, { params });
  }

  // O que vence primeiro vem antes. sePrecisar: o id é da prescrição do internado
  lotes(id: number, pagina: number, sePrecisar = false): Observable<Pagina<LoteDisponivel>> {
    const params = new HttpParams().set('page', pagina).set('size', 10);
    return this.http.get<Pagina<LoteDisponivel>>(`${this.alvo(id, sePrecisar)}/lotes`, { params });
  }

  // Quantidade zero: saiu de um frasco já aberto, sem baixa no estoque
  aplicar(id: number, loteId: number | null, quantidade: number, sePrecisar = false): Observable<void> {
    return this.http.post<void>(`${this.alvo(id, sePrecisar)}/aplicacao`, { loteId, quantidade });
  }

  private alvo(id: number, sePrecisar: boolean): string {
    return sePrecisar ? `${API_URL}/internacoes/prescricoes/${id}` : `${this.url}/${id}`;
  }

  naoAplicar(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/nao-aplicada`, { motivo });
  }

  suspender(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/suspensao`, { motivo });
  }
}
