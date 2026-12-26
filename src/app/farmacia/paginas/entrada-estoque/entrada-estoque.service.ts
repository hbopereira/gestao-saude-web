import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { EntradaEstoque, NovaEntradaEstoque } from '../../model/entrada-estoque';
import { Pagina } from '../../../model/pagina';

// Entrada não pode ser alterada nem excluída na API
@Injectable({ providedIn: 'root' })
export class EntradaEstoqueService {
  private http = inject(HttpClient);
  private url = `${API_URL}/entradas-estoque`;

  listar(pagina: number, tamanho: number): Observable<Pagina<EntradaEstoque>> {
    return this.http.get<Pagina<EntradaEstoque>>(this.url, {
      params: { page: pagina, size: tamanho, sort: 'dataEntrada,desc' },
    });
  }

  salvar(entrada: NovaEntradaEstoque): Observable<EntradaEstoque> {
    return this.http.post<EntradaEstoque>(this.url, entrada);
  }

  // Desfaz o efeito no saldo; o registro continua no histórico como estornado
  estornar(id: number, motivo: string): Observable<EntradaEstoque> {
    return this.http.post<EntradaEstoque>(`${this.url}/${id}/estorno`, { motivo });
  }
}
