import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Dispensacao, NovaDispensacao, RetiradaRecente } from '../../model/dispensacao';
import { ReceitaAberta } from '../../model/receita';
import { Pagina } from '../../../model/pagina';

@Injectable({ providedIn: 'root' })
export class DispensacaoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/dispensacoes`;

  // Com paciente, traz só o histórico dele
  listar(pagina: number, tamanho: number, pacienteId: number | null): Observable<Pagina<Dispensacao>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataDispensacao,desc');
    if (pacienteId) {
      params = params.set('pacienteId', pacienteId);
    }
    return this.http.get<Pagina<Dispensacao>>(this.url, { params });
  }

  // Nulo quando o paciente pode retirar normalmente
  retiradaRecente(pacienteId: number, produtoId: number): Observable<RetiradaRecente | null> {
    return this.http.get<RetiradaRecente | null>(`${this.url}/retirada-recente`, { params: { pacienteId, produtoId } });
  }

  // Do hospital, dentro da validade e com algo a entregar
  receitasAbertas(pacienteId: number): Observable<Pagina<ReceitaAberta>> {
    return this.http.get<Pagina<ReceitaAberta>>(`${API_URL}/receitas`, { params: { pacienteId, page: 0, size: 5 } });
  }

  registrar(dispensacao: NovaDispensacao): Observable<Dispensacao> {
    return this.http.post<Dispensacao>(this.url, dispensacao);
  }
}
