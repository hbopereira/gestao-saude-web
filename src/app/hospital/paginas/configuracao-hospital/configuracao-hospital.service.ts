import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { PrazoRisco, Risco } from '../../model/atendimento';

export interface UnidadeEstoque {
  id: number;
  nome: string;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracaoHospitalService {
  private http = inject(HttpClient);

  prazos(): Observable<PrazoRisco[]> {
    return this.http.get<PrazoRisco[]>(`${API_URL}/prazos-risco`);
  }

  alterarPrazo(risco: Risco, minutos: number): Observable<PrazoRisco> {
    return this.http.put<PrazoRisco>(`${API_URL}/prazos-risco/${risco}`, { minutos });
  }

  // De qual unidade sai o medicamento aplicado; nulo enquanto ninguém escolheu
  unidade(): Observable<UnidadeEstoque | null> {
    return this.http.get<{ unidadeSaudeId: number | null }>(`${API_URL}/configuracao-hospital/unidade`).pipe(
      switchMap(({ unidadeSaudeId: id }) => id ? this.http.get<UnidadeEstoque>(`${API_URL}/unidades-saude/resumos/${id}`) : of(null)));
  }

  escolherUnidade(unidadeSaudeId: number): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/unidade`, { unidadeSaudeId });
  }

  buscarUnidades(busca: string, pagina: number): Observable<Pagina<UnidadeEstoque>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('sort', 'nome,asc').set('ativo', true)
      .set('satelites', false).set('busca', busca.trim());
    return this.http.get<Pagina<UnidadeEstoque>>(`${API_URL}/unidades-saude/resumos`, { params });
  }

  // As farmácias satélites do hospital e a que já vem escolhida ao aplicar
  satelites(): Observable<{ padraoId: number | null; satelites: UnidadeEstoque[] }> {
    return this.http.get<{ padraoId: number | null; satelites: UnidadeEstoque[] }>(`${API_URL}/configuracao-hospital/satelites`);
  }

  escolherSatelitePadrao(sateliteId: number): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/satelite-padrao`, { sateliteId });
  }

  // Por quantos dias a farmácia aceita a receita da alta
  validadeReceita(): Observable<number> {
    return this.http.get<{ dias: number }>(`${API_URL}/configuracao-hospital/receita`).pipe(map((r) => r.dias));
  }

  alterarValidadeReceita(dias: number): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/receita`, { dias });
  }

  // Por quantos dias o exame para depois da alta fica na lista
  prazoExame(): Observable<number> {
    return this.http.get<{ dias: number }>(`${API_URL}/configuracao-hospital/exames`).pipe(map((r) => r.dias));
  }

  alterarPrazoExame(dias: number): Observable<void> {
    return this.http.put<void>(`${API_URL}/configuracao-hospital/exames`, { dias });
  }

  // Endereço da tela que fica aberta na TV, sem login
  enderecoTv(): Observable<string> {
    return this.http.get<{ chave: string }>(`${API_URL}/tv/chave`).pipe(map((r) => `/tv/${r.chave}`));
  }

  trocarEnderecoTv(): Observable<string> {
    return this.http.post<{ chave: string }>(`${API_URL}/tv/chave`, {}).pipe(map((r) => `/tv/${r.chave}`));
  }
}
