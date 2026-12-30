import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import {
  AtendidoPapel, AtendimentoAnterior, Classificacao, Consulta, EventoHistorico, FichaAtendimento, FichaDigitada, FichaImpressa, ItemFila,
  Medico, ResumoAtendimentos, SenhaGerada, SituacaoAmbulancia, StatusAtendimento,
} from '../../model/atendimento';
import { ItemSaida, ReceitaImpressa } from '../../model/alta';
import { Medicamento } from '../../model/medicacao';
import { corpoConsulta } from '../../util/conduta';

@Injectable({ providedIn: 'root' })
export class AtendimentoService {
  private http = inject(HttpClient);
  private url = `${API_URL}/pronto-atendimento`;

  // Já vem do mais grave para o menos grave; sem status, traz todos os que estão no hospital.
  // noPapel nulo traz os do papel e os do sistema
  fila(status: StatusAtendimento[], noPapel: boolean | null, pagina: number, tamanho: number): Observable<Pagina<ItemFila>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    if (status.length) {
      params = params.set('status', status.join(','));
    }
    if (noPapel !== null) {
      params = params.set('noPapel', noPapel);
    }
    return this.http.get<Pagina<ItemFila>>(this.url, { params });
  }

  resumo(): Observable<ResumoAtendimentos> {
    return this.http.get<ResumoAtendimentos>(`${this.url}/resumo`);
  }

  receber(pacienteId: number, queixa: string, noPapel: boolean): Observable<SenhaGerada> {
    return this.http.post<SenhaGerada>(this.url, { pacienteId, queixa, noPapel });
  }

  chamar(id: number, destino: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/chamada`, { destino });
  }

  desistir(id: number, motivo: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/desistencia`, { motivo });
  }

  // A API registra quem abriu a ficha
  ficha(id: number): Observable<FichaAtendimento> {
    return this.http.get<FichaAtendimento>(`${this.url}/${id}/ficha`);
  }

  // Só os encerrados. Sem as datas, traz todos
  anteriores(pacienteId: number, inicio: string, fim: string, pagina: number, tamanho: number): Observable<Pagina<AtendimentoAnterior>> {
    let params = new HttpParams().set('pacienteId', pacienteId).set('page', pagina).set('size', tamanho);
    if (inicio) {
      params = params.set('inicio', inicio);
    }
    if (fim) {
      params = params.set('fim', fim);
    }
    return this.http.get<Pagina<AtendimentoAnterior>>(`${this.url}/anteriores`, { params });
  }

  // Os atendidos no papel. Sem o paciente e o médico, traz os de todos
  fichasDigitadas(filtro: { pacienteId: number | null; medicoId: number | null; inicio: string; fim: string }, pagina: number,
    tamanho: number): Observable<Pagina<FichaDigitada>> {
    let params = new HttpParams().set('page', pagina).set('size', tamanho);
    for (const [nome, valor] of Object.entries(filtro)) {
      if (valor) {
        params = params.set(nome, valor);
      }
    }
    return this.http.get<Pagina<FichaDigitada>>(`${this.url}/fichas-digitadas`, { params });
  }

  historico(id: number, pagina: number, tamanho: number): Observable<Pagina<EventoHistorico>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho);
    return this.http.get<Pagina<EventoHistorico>>(`${this.url}/${id}/historico`, { params });
  }

  classificar(id: number, dados: Classificacao): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/classificacao`, dados);
  }

  // Com os sinais que a enfermagem já digitou
  fichaImpressa(id: number): Observable<FichaImpressa> {
    return this.http.get<FichaImpressa>(`${this.url}/${id}/ficha-impressa`);
  }

  // Sem os sinais vitais e sem a cor, para anotar à mão
  fichaRecepcao(id: number): Observable<FichaImpressa> {
    return this.http.get<FichaImpressa>(`${this.url}/${id}/ficha-recepcao`);
  }

  medicos(busca: string, pagina: number): Observable<Pagina<Medico>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('busca', busca.trim());
    return this.http.get<Pagina<Medico>>(`${this.url}/medicos`, { params });
  }

  registrarPapel(id: number, dados: AtendidoPapel): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/papel`, dados);
  }

  // Quem já tinha entrado no sistema vai ser atendido na folha
  passarParaPapel(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/passar-para-papel`, null);
  }

  // O médico que entrou no plantão usa o sistema
  passarParaSistema(id: number): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/passar-para-sistema`, null);
  }

  // Nulo quando o médico não está com ninguém
  consultaAtual(): Observable<FichaAtendimento | null> {
    return this.http.get<FichaAtendimento | null>(`${this.url}/consulta`);
  }

  chamarProximo(destino: string): Observable<FichaAtendimento> {
    return this.http.post<FichaAtendimento>(`${this.url}/consulta/proximo`, { destino });
  }

  atender(id: number, destino: string): Observable<FichaAtendimento> {
    return this.http.post<FichaAtendimento>(`${this.url}/consulta/${id}`, { destino });
  }

  // Vai também com quem o paciente estava na lista, para a API recusar se já mudou
  assumir(id: number, medicoAnteriorId: number): Observable<FichaAtendimento> {
    return this.http.post<FichaAtendimento>(`${this.url}/consulta/${id}/assumir`, { medicoAnteriorId });
  }

  // Nulo quando não há pedido em aberto
  ambulancia(id: number): Observable<SituacaoAmbulancia | null> {
    return this.http.get<SituacaoAmbulancia | null>(`${this.url}/${id}/ambulancia`);
  }

  saidas(pagina: number, tamanho: number): Observable<Pagina<ItemSaida>> {
    const params = new HttpParams().set('page', pagina).set('size', tamanho);
    return this.http.get<Pagina<ItemSaida>>(`${this.url}/saidas`, { params });
  }

  // Com o saldo das farmácias que entregam ao paciente
  medicamentosParaCasa(busca: string, pagina: number): Observable<Pagina<Medicamento>> {
    const params = new HttpParams().set('page', pagina).set('size', 20).set('busca', busca.trim());
    return this.http.get<Pagina<Medicamento>>(`${this.url}/consulta/medicamentos`, { params });
  }

  receita(id: number): Observable<ReceitaImpressa> {
    return this.http.get<ReceitaImpressa>(`${this.url}/consulta/${id}/receita`);
  }

  informarDeclaracaoObito(id: number, numero: string): Observable<void> {
    return this.http.post<void>(`${this.url}/consulta/${id}/declaracao-obito`, { numero });
  }

  concluir(id: number, consulta: Consulta): Observable<void> {
    return this.http.put<void>(`${this.url}/consulta/${id}`, corpoConsulta(consulta));
  }
}
