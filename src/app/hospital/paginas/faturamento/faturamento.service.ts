import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { DadosSus } from '../../../model/paciente';
import { Pagina } from '../../../model/pagina';
import { CadastroSus, FichaAih, ItemAih, Laudo, Pendencia, Procedimento, ProcedimentoResumo, ResumoMes, TipoPendencia } from '../../model/faturamento';

@Injectable({ providedIn: 'root' })
export class FaturamentoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/faturamento`;
  private urlProcedimentos = `${API_URL}/procedimentos`;

  resumo(mes: string): Observable<ResumoMes> {
    return this.http.get<ResumoMes>(`${this.url}/resumo`, { params: { mes } });
  }

  pendencias(tipo: TipoPendencia, mes: string, pagina: number, tamanho: number): Observable<Pagina<Pendencia>> {
    return this.http.get<Pagina<Pendencia>>(`${this.url}/pendencias/${tipo}`, { params: { mes, page: pagina, size: tamanho } });
  }

  internacoes(mes: string, pagina: number, tamanho: number): Observable<Pagina<ItemAih>> {
    return this.http.get<Pagina<ItemAih>>(`${this.url}/internacoes`, { params: { mes, page: pagina, size: tamanho } });
  }

  usarProcedimento(procedimentoId: number): Observable<void> {
    return this.http.put<void>(`${this.url}/procedimento-atendimento`, { procedimentoId });
  }

  paciente(id: number): Observable<DadosSus> {
    return this.http.get<DadosSus>(`${this.url}/pacientes/${id}`);
  }

  completarPaciente(id: number, dados: DadosSus): Observable<void> {
    return this.http.put<void>(`${this.url}/pacientes/${id}`, dados);
  }

  profissional(id: number): Observable<CadastroSus> {
    return this.http.get<CadastroSus>(`${this.url}/profissionais/${id}`);
  }

  completarProfissional(id: number, dados: CadastroSus): Observable<void> {
    return this.http.put<void>(`${this.url}/profissionais/${id}`, dados);
  }

  informarCid(atendimentoId: number, cid: string): Observable<void> {
    return this.http.put<void>(`${this.url}/atendimentos/${atendimentoId}/cid`, { cid });
  }

  abrir(internacaoId: number): Observable<FichaAih> {
    return this.http.get<FichaAih>(`${this.url}/internacoes/${internacaoId}`);
  }

  salvar(internacaoId: number, laudo: Laudo): Observable<FichaAih> {
    return this.http.put<FichaAih>(`${this.url}/internacoes/${internacaoId}`, laudo);
  }

  marcarEnviada(internacaoId: number, mes: string): Observable<void> {
    return this.http.post<void>(`${this.url}/internacoes/${internacaoId}/envio`, null, { params: { mes } });
  }

  desfazerEnvio(internacaoId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/internacoes/${internacaoId}/envio`);
  }

  // Só os ativos, da internação (AIH) ou do pronto-atendimento (BPA)
  escolherProcedimento(aih: boolean, busca: string, pagina: number): Observable<Pagina<ProcedimentoResumo>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('sort', 'nome,asc').set('aih', aih).set('busca', busca.trim());
    return this.http.get<Pagina<ProcedimentoResumo>>(`${this.urlProcedimentos}/escolha`, { params });
  }

  procedimentos(pagina: number, tamanho: number, busca: string): Observable<Pagina<Procedimento>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho).set('sort', 'nome,asc').set('busca', busca.trim());
    return this.http.get<Pagina<Procedimento>>(this.urlProcedimentos, { params });
  }

  salvarProcedimento(p: Procedimento): Observable<Procedimento> {
    return p.id ? this.http.put<Procedimento>(`${this.urlProcedimentos}/${p.id}`, p) : this.http.post<Procedimento>(this.urlProcedimentos, p);
  }
}
