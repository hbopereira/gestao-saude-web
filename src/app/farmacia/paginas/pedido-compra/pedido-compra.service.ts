import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { ItemPedido, NovoPedidoCompra, PedidoCompra, SugestaoCompra } from '../../model/pedido-compra';

@Injectable({ providedIn: 'root' })
export class PedidoCompraService {
  private http = inject(HttpClient);
  private url = `${API_URL}/pedidos-compra`;

  // Itens escolhidos na sugestão, até a tela de pedidos pegar
  private rascunho: ItemPedido[] = [];

  guardarRascunho(itens: ItemPedido[]): void {
    this.rascunho = itens;
  }

  pegarRascunho(): ItemPedido[] {
    const itens = this.rascunho;
    this.rascunho = [];
    return itens;
  }

  sugerir(pagina: number, tamanho: number, filtro: { mesesConsumo: number; mesesCobertura: number; busca: string; todos: boolean }): Observable<Pagina<SugestaoCompra>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho)
      .set('mesesConsumo', filtro.mesesConsumo).set('mesesCobertura', filtro.mesesCobertura).set('todos', filtro.todos);
    if (filtro.busca.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }
    return this.http.get<Pagina<SugestaoCompra>>(`${this.url}/sugestao`, { params });
  }

  listar(pagina: number, tamanho: number, fornecedorId: number | null, emAberto: boolean): Observable<Pagina<PedidoCompra>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataPedido,desc')
      .set('emAberto', emAberto);
    if (fornecedorId) {
      params = params.set('fornecedorId', fornecedorId);
    }
    return this.http.get<Pagina<PedidoCompra>>(this.url, { params });
  }

  buscar(id: number): Observable<PedidoCompra> {
    return this.http.get<PedidoCompra>(`${this.url}/${id}`);
  }

  registrar(pedido: NovoPedidoCompra): Observable<PedidoCompra> {
    return this.http.post<PedidoCompra>(this.url, pedido);
  }

  encerrar(id: number, motivo: string): Observable<PedidoCompra> {
    return this.http.post<PedidoCompra>(`${this.url}/${id}/encerramento`, { motivo });
  }
}
