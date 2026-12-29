import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { AlvoMedicacao, LocalMedicacao, LoteDisponivel, Medicacao, Medicamento, SaidaLote, StatusMedicacao } from '../../model/medicacao';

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

  // De onde pode sair, com o saldo do medicamento
  locais(alvo: AlvoMedicacao): Observable<LocalMedicacao[]> {
    return this.http.get<LocalMedicacao[]>(`${this.endereco(alvo)}/locais`);
  }

  // O que vence primeiro vem antes
  lotes(alvo: AlvoMedicacao, localId: number, pagina: number): Observable<Pagina<LoteDisponivel>> {
    const params = new HttpParams().set('localId', localId).set('page', pagina).set('size', 10);
    return this.http.get<Pagina<LoteDisponivel>>(`${this.endereco(alvo)}/lotes`, { params });
  }

  // Quantidade zero: saiu de um frasco já aberto, sem baixa no estoque
  aplicar(alvo: AlvoMedicacao, saida: SaidaLote): Observable<void> {
    return this.http.post<void>(`${this.endereco(alvo)}/aplicacao`, { loteId: saida.loteId, quantidade: saida.quantidade });
  }

  private endereco({ id, sePrecisar, produtoId }: AlvoMedicacao): string {
    return produtoId ? `${this.url}/produtos/${produtoId}` : sePrecisar ? `${API_URL}/internacoes/prescricoes/${id}` : `${this.url}/${id}`;
  }

  // voltouParaLista: falso na dose "se precisar" e na que o médico suspendeu
  desfazer(id: number, motivo: string): Observable<{ voltouParaLista: boolean }> {
    return this.http.post<{ voltouParaLista: boolean }>(`${this.url}/${id}/desfazer-aplicacao`, { motivo });
  }

  naoAplicar(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/nao-aplicada`, { motivo });
  }

  suspender(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/suspensao`, { motivo });
  }
}
