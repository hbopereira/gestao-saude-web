import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../constantes/api';
import { Pagina } from '../../../model/pagina';
import { Etapa, KmViagem, NovoAbastecimento, PosicaoCelular, ViagemMotorista } from '../../model/minhas-viagens';

@Injectable({ providedIn: 'root' })
export class MinhasViagensService {
  private http = inject(HttpClient);
  private url = `${API_URL}/minhas-viagens`;

  // A que está fazendo, as próximas e, por último, as terminadas hoje
  listar(pagina: number, tamanho: number): Observable<Pagina<ViagemMotorista>> {
    return this.http.get<Pagina<ViagemMotorista>>(this.url, { params: { page: pagina, size: tamanho } });
  }

  registrar(id: number, etapa: Etapa, haSegundos: number, km: KmViagem | null): Observable<ViagemMotorista> {
    return this.http.post<ViagemMotorista>(`${this.url}/${id}/${etapa}`, { haSegundos, ...km });
  }

  // A chave identifica o registro: repetir o envio não soma duas vezes
  abastecer(id: number, haSegundos: number, dados: NovoAbastecimento, chave: string): Observable<ViagemMotorista> {
    return this.http.post<ViagemMotorista>(`${this.url}/${id}/abastecimento`, { haSegundos, ...dados, chave });
  }

  enviarPosicoes(id: number, posicoes: PosicaoCelular[]): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/posicoes`, { posicoes });
  }
}
