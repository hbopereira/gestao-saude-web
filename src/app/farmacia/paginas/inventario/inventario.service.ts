import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Inventario, InventarioItem, ResumoInventario } from '../../model/inventario';
import { Pagina } from '../../../model/pagina';
import { Relatorio } from '../../../model/relatorio';

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private http = inject(HttpClient);
  private url = `${API_URL}/inventarios`;

  listar(pagina: number, tamanho: number): Observable<Pagina<Inventario>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'dataAbertura,desc');
    return this.http.get<Pagina<Inventario>>(this.url, { params });
  }

  abrir(unidadeSaudeId: number): Observable<Inventario> {
    return this.http.post<Inventario>(this.url, { unidadeSaudeId });
  }

  resumo(id: number): Observable<ResumoInventario> {
    return this.http.get<ResumoInventario>(`${this.url}/${id}/resumo`);
  }

  itens(id: number, pagina: number, tamanho: number, situacao: string, busca: string): Observable<Pagina<InventarioItem>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    if (situacao) {
      params = params.set('situacao', situacao);
    }
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    return this.http.get<Pagina<InventarioItem>>(`${this.url}/${id}/itens`, { params });
  }

  // Lote achado na prateleira que não está na lista
  incluir(id: number, item: { produtoId: number; numeroLote: string; validade: string }): Observable<InventarioItem> {
    return this.http.post<InventarioItem>(`${this.url}/${id}/itens`, item);
  }

  // Quantidade nula desfaz a contagem
  contar(id: number, itemId: number, quantidade: number | null): Observable<InventarioItem> {
    return this.http.put<InventarioItem>(`${this.url}/${id}/itens/${itemId}`, { quantidade });
  }

  concluir(id: number, justificativa: string | null): Observable<Inventario> {
    return this.http.post<Inventario>(`${this.url}/${id}/conclusao`, { justificativa });
  }

  cancelar(id: number, motivo: string): Observable<Inventario> {
    return this.http.post<Inventario>(`${this.url}/${id}/cancelamento`, { motivo });
  }

  // Folha para contar no papel ou, depois de finalizado, o resultado
  folha(id: number): Observable<Relatorio> {
    return this.http.get<Relatorio>(`${this.url}/${id}/folha`);
  }
}
