import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { FiltroViagem, NovaViagem, PacienteCadastro, PassageiroViagem, PessoaViagem, Viagem } from '../../model/transporte';

@Injectable({ providedIn: 'root' })
export class ViagemService {
  private http = inject(HttpClient);
  private url = `${API_URL}/viagens`;

  // As que faltam fazer vêm da mais próxima para a mais distante; no histórico, a mais recente primeiro
  listar(pagina: number, tamanho: number, filtro: FiltroViagem): Observable<Pagina<Viagem>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho)
      .set('sort', `saidaPrevista,${filtro.emAberto ? 'asc' : 'desc'}`).set('emAberto', filtro.emAberto);
    if (filtro.inicio) {
      params = params.set('inicio', filtro.inicio);
    }
    if (filtro.fim) {
      params = params.set('fim', filtro.fim);
    }
    if (filtro.veiculoId) {
      params = params.set('veiculoId', filtro.veiculoId);
    }
    return this.http.get<Pagina<Viagem>>(this.url, { params });
  }

  // Todas as viagens do período, para o calendário: busca as páginas que faltarem depois da primeira
  listarPeriodo(inicio: string, fim: string): Observable<Viagem[]> {
    const pagina = (numero: number) => this.http.get<Pagina<Viagem>>(this.url, {
      params: new HttpParams().set('page', numero).set('size', 100).set('inicio', inicio).set('fim', fim)
        .append('sort', 'saidaPrevista,asc').append('sort', 'id,asc'),
    });
    return pagina(0).pipe(switchMap((primeira) => {
      const outras = Array.from({ length: Math.max(0, primeira.page.totalPages - 1) }, (_, i) => pagina(i + 1));
      return (outras.length ? forkJoin(outras) : of([])).pipe(
        map((paginas) => [primeira, ...paginas].flatMap((p) => p.content)));
    }));
  }

  buscarPorId(id: number): Observable<Viagem> {
    return this.http.get<Viagem>(`${this.url}/${id}`);
  }

  // Sugestões do cadastro para o nome digitado; poucas, porque digitar mais letras já aproxima
  buscarPacientes(busca: string): Observable<PacienteCadastro[]> {
    const params = new HttpParams().set('busca', busca).set('page', 0).set('size', 5);
    return this.http.get<Pagina<PacienteCadastro>>(`${this.url}/pacientes`, { params }).pipe(map((r) => r.content));
  }

  listarPessoas(id: number): Observable<PessoaViagem[]> {
    return this.http.get<PessoaViagem[]>(`${this.url}/${id}/pessoas`);
  }

  // Nomes de várias viagens em uma consulta só
  listarPassageiros(viagens: number[]): Observable<PassageiroViagem[]> {
    return this.http.get<PassageiroViagem[]>(`${this.url}/pessoas`, { params: { ids: viagens.join(',') } });
  }

  adicionarPessoa(id: number, pessoa: PessoaViagem): Observable<Viagem> {
    return this.http.post<Viagem>(`${this.url}/${id}/pessoas`, pessoa);
  }

  agendar(viagem: NovaViagem): Observable<Viagem> {
    return this.http.post<Viagem>(this.url, viagem);
  }

  alterar(id: number, viagem: NovaViagem): Observable<Viagem> {
    return this.http.put<Viagem>(`${this.url}/${id}`, viagem);
  }

  registrar(id: number, momento: 'saida' | 'chegada', quando: string, km: number | null): Observable<Viagem> {
    return this.http.post<Viagem>(`${this.url}/${id}/${momento}`, { quando, km });
  }

  chegarAoDestino(id: number, quando: string): Observable<Viagem> {
    return this.http.post<Viagem>(`${this.url}/${id}/chegada-destino`, { quando });
  }

  // Sem a chegada ao destino ou a volta, ela é desfeita
  corrigirHorarios(id: number, saidaEm: string, chegouDestinoEm: string | null, retornoEm: string | null): Observable<Viagem> {
    return this.http.put<Viagem>(`${this.url}/${id}/horarios`, { saidaEm, chegouDestinoEm, retornoEm });
  }

  cancelar(id: number, motivo: string): Observable<Viagem> {
    return this.http.post<Viagem>(`${this.url}/${id}/cancelamento`, { motivo });
  }
}
