import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { SaidaEstoque, NovaSaidaEstoque } from '../../model/saida-estoque';

// Saída não pode ser alterada nem excluída na API
@Injectable({ providedIn: 'root' })
export class SaidaEstoqueService {
  private http = inject(HttpClient);
  private url = `${API_URL}/saidas-estoque`;

  listar(pagina: number, tamanho: number): Observable<Pagina<SaidaEstoque>> {
    return this.http.get<Pagina<SaidaEstoque>>(this.url, {
      params: { page: pagina, size: tamanho, sort: 'dataSaida,desc' },
    });
  }

  salvar(saida: NovaSaidaEstoque): Observable<SaidaEstoque> {
    return this.http.post<SaidaEstoque>(this.url, saida);
  }

  // Desfaz o efeito no saldo; o registro continua no histórico como estornado
  estornar(id: number, motivo: string): Observable<SaidaEstoque> {
    return this.http.post<SaidaEstoque>(`${this.url}/${id}/estorno`, { motivo });
  }
}
