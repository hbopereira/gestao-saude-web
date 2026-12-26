import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Consulta } from '../../model/atendimento';
import {
  Dia, Evolucao, FichaInternacao, ItemEspera, ItemLeito, Medicao, NovaPrescricao, Plantao, Prescricao, ResumoPlantao, SinaisMedidos, Tarefa,
} from '../../model/internacao';
import { FolhaEvolucao, FolhaPrescricao, FolhaResumo } from '../../model/impresso';
import { BalancoDia, Liquido, NovoLiquido } from '../../model/liquido';
import { corpoConsulta } from '../../util/conduta';

@Injectable({ providedIn: 'root' })
export class InternacaoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/internacoes`;

  // Inteiro, sem páginas: são os leitos do hospital
  mapa(): Observable<ItemLeito[]> {
    return this.http.get<ItemLeito[]>(`${API_URL}/leitos/mapa`);
  }

  liberarLeito(id: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/leitos/${id}/liberacao`, {});
  }

  aguardandoLeito(pagina: number, tamanho: number): Observable<Pagina<ItemEspera>> {
    return this.pagina(`${this.url}/aguardando-leito`, pagina, tamanho);
  }

  // Serve para internar e para trocar de leito
  escolherLeito(id: number, leitoId: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/leito`, { leitoId });
  }

  // A API registra quem abriu a ficha
  ficha(id: number): Observable<FichaInternacao> {
    return this.http.get<FichaInternacao>(`${this.url}/${id}`);
  }

  tarefas(pagina: number, tamanho: number): Observable<Pagina<Tarefa>> {
    return this.pagina(`${this.url}/tarefas`, pagina, tamanho);
  }

  salvarDia(id: number, dia: Dia): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/dia`, {
      ...dia,
      altaPrevista: dia.altaPrevista || null,
      prescricoes: dia.prescricoes.map(({ medicamento, ...p }) => p),
    });
  }

  // Sem dia, o de agora
  balanco(id: number, dia?: string): Observable<BalancoDia> {
    const params = dia ? new HttpParams().set('dia', dia) : undefined;
    return this.http.get<BalancoDia>(`${this.url}/${id}/liquidos/balanco`, { params });
  }

  liquidos(id: number, dia: string, pagina: number, tamanho: number): Observable<Pagina<Liquido>> {
    const params = new HttpParams().set('dia', dia).set('page', pagina).set('size', tamanho);
    return this.http.get<Pagina<Liquido>>(`${this.url}/${id}/liquidos`, { params });
  }

  registrarLiquido(id: number, liquido: NovoLiquido): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/liquidos`, liquido);
  }

  anularLiquido(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/liquidos/${id}/anulacao`, { motivo });
  }

  evolucoes(id: number, pagina: number, tamanho: number): Observable<Pagina<Evolucao>> {
    return this.pagina(`${this.url}/${id}/evolucoes`, pagina, tamanho);
  }

  anularEvolucao(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/evolucoes/${id}/anulacao`, { motivo });
  }

  prescricoes(id: number, pagina: number, tamanho: number): Observable<Pagina<Prescricao>> {
    return this.pagina(`${this.url}/${id}/prescricoes`, pagina, tamanho);
  }

  // O que está para vencer, já no próximo horário, para o médico conferir
  repeticao(id: number): Observable<NovaPrescricao[]> {
    return this.http.get<NovaPrescricao[]>(`${this.url}/${id}/prescricoes/repeticao`);
  }

  seNecessario(pagina: number, tamanho: number): Observable<Pagina<Prescricao>> {
    return this.pagina(`${this.url}/prescricoes/se-necessario`, pagina, tamanho);
  }

  suspenderPrescricao(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/prescricoes/${id}/suspensao`, { motivo });
  }

  sinais(id: number, pagina: number, tamanho: number): Observable<Pagina<SinaisMedidos>> {
    return this.pagina(`${this.url}/${id}/sinais`, pagina, tamanho);
  }

  // Devolve o que ficou fora do limite
  medir(id: number, medicao: Medicao): Observable<{ alterados: string | null }> {
    return this.http.post<{ alterados: string | null }>(`${this.url}/${id}/sinais`, medicao);
  }

  anularSinais(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/sinais/${id}/anulacao`, { motivo });
  }

  cancelarPedido(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/cancelamento`, {});
  }

  darSaida(id: number, saida: Consulta): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/saida`, corpoConsulta(saida));
  }

  cancelarTransferencia(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}/transferencia`);
  }

  // As folhas para imprimir
  folhaPrescricao(id: number): Observable<FolhaPrescricao> {
    return this.http.get<FolhaPrescricao>(`${this.url}/${id}/impressos/prescricao`);
  }

  folhaEvolucao(id: number, inicio: string, fim: string): Observable<FolhaEvolucao> {
    const params = new HttpParams().set('inicio', inicio).set('fim', fim);
    return this.http.get<FolhaEvolucao>(`${this.url}/${id}/impressos/evolucao`, { params });
  }

  folhaResumo(id: number): Observable<FolhaResumo> {
    return this.http.get<FolhaResumo>(`${this.url}/${id}/impressos/resumo`);
  }

  plantaoAtual(): Observable<ResumoPlantao> {
    return this.http.get<ResumoPlantao>(`${API_URL}/plantoes/atual`);
  }

  plantao(id: number): Observable<ResumoPlantao> {
    return this.http.get<ResumoPlantao>(`${API_URL}/plantoes/${id}`);
  }

  plantoes(pagina: number, tamanho: number): Observable<Pagina<Plantao>> {
    return this.pagina(`${API_URL}/plantoes`, pagina, tamanho);
  }

  passarPlantao(recado: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/plantoes`, { recado });
  }

  receberPlantao(id: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/plantoes/${id}/recebimento`, {});
  }

  private pagina<T>(url: string, pagina: number, tamanho: number): Observable<Pagina<T>> {
    return this.http.get<Pagina<T>>(url, { params: new HttpParams().set('page', pagina).set('size', tamanho) });
  }
}
