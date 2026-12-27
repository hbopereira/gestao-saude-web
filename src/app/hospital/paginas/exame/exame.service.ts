import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { AnexoExame, Exame, PedidoExame, PedidoExameImpresso, StatusExame, TipoExame } from '../../model/exame';

export interface FiltroExame {
  atendimentoId?: number;
  // Do mesmo paciente, em outros atendimentos
  anterioresA?: number;
  status?: StatusExame[];
  desde?: string;
  depoisDaAlta?: boolean;
  // Nome do paciente. Acha também o que passou do prazo
  busca?: string;
}

@Injectable({ providedIn: 'root' })
export class ExameService {
  private http = inject(HttpClient);
  private url = `${API_URL}/exames`;
  private tiposUrl = `${API_URL}/tipos-exame`;

  // Os que faltam vêm primeiro, com os urgentes na frente
  listar(pagina: number, tamanho: number, filtro: FiltroExame): Observable<Pagina<Exame>> {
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
    if (filtro.anterioresA) {
      params = params.set('anterioresA', filtro.anterioresA);
    }
    if (filtro.depoisDaAlta !== undefined) {
      params = params.set('depoisDaAlta', filtro.depoisDaAlta);
    }
    if (filtro.busca) {
      params = params.set('busca', filtro.busca);
    }
    return this.http.get<Pagina<Exame>>(this.url, { params });
  }

  pedir(pedido: PedidoExame): Observable<void> {
    return this.http.post<void>(this.url, pedido);
  }

  // Sem isto, a alta cancela o exame que não foi feito
  deixarParaDepoisDaAlta(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/depois-da-alta`, {});
  }

  pedidoImpresso(atendimentoId: number): Observable<PedidoExameImpresso> {
    return this.http.get<PedidoExameImpresso>(`${this.url}/pedido-impresso/${atendimentoId}`);
  }

  marcarFeito(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/feito`, {});
  }

  informarResultado(id: number, resultado: string, prontoEm: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/resultado`, { resultado, prontoEm });
  }

  cancelar(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/cancelamento`, { motivo });
  }

  anularResultado(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/anulacao`, { motivo });
  }

  anexos(exameId: number): Observable<AnexoExame[]> {
    return this.http.get<AnexoExame[]>(`${this.url}/${exameId}/anexos`);
  }

  anexar(exameId: number, arquivo: File): Observable<void> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo, arquivo.name);
    return this.http.post<void>(`${this.url}/${exameId}/anexos`, corpo);
  }

  // A API registra quem abriu
  abrirAnexo(id: number): Observable<Blob> {
    return this.http.get(`${this.url}/anexos/${id}`, { responseType: 'blob' });
  }

  anularAnexo(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/anexos/${id}/anulacao`, { motivo });
  }

  // Para escolher no pedido
  buscarTipos(busca: string, pagina: number): Observable<Pagina<{ id: number; nome: string }>> {
    const params = new HttpParams().set('page', pagina).set('size', 10).set('sort', 'nome,asc').set('ativo', true).set('busca', busca.trim());
    return this.http.get<Pagina<{ id: number; nome: string }>>(`${this.tiposUrl}/resumos`, { params });
  }

  tipos(pagina: number, tamanho: number): Observable<Pagina<TipoExame>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho).append('sort', 'ativo,desc').append('sort', 'nome,asc');
    return this.http.get<Pagina<TipoExame>>(this.tiposUrl, { params });
  }

  salvarTipo(tipo: TipoExame): Observable<TipoExame> {
    const dados = { nome: tipo.nome.trim(), ativo: tipo.ativo ?? true, versao: tipo.versao };
    return tipo.id ? this.http.put<TipoExame>(`${this.tiposUrl}/${tipo.id}`, dados) : this.http.post<TipoExame>(this.tiposUrl, dados);
  }
}
