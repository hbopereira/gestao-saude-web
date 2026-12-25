import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { AuthService } from '../../../seguranca/auth.service';
import { textoErro } from '../../../util/erros';
import { Etapa, KmViagem, ViagemMotorista } from '../../model/minhas-viagens';
import { MinhasViagensService } from './minhas-viagens.service';

export interface Registro {
  usuarioId: number;
  viagemId: number;
  etapa: Etapa;
  // Momento do toque, em milissegundos
  em: number;
  // Nulo na chegada ao destino
  km: KmViagem | null;
}

const CHAVE = 'gestao-saude.registros-motorista';

// Guarda no celular o que o motorista registrou, até a API confirmar: na estrada a internet falha.
// Só o número da viagem, a hora e o km, sem nome de paciente
@Injectable({ providedIn: 'root' })
export class RegistrosService {
  private auth = inject(AuthService);
  private service = inject(MinhasViagensService);

  private enviando = false;
  // A última tentativa falhou, e não apenas ainda não terminou
  falhou = false;
  private confirmada$ = new Subject<ViagemMotorista>();
  private recusado$ = new Subject<string>();

  // A API gravou
  get confirmada(): Observable<ViagemMotorista> {
    return this.confirmada$;
  }

  // A API não aceitou, com o motivo
  get recusado(): Observable<string> {
    return this.recusado$;
  }

  pendentes(): Registro[] {
    return this.todos().filter((r) => r.usuarioId === this.auth.usuario?.id);
  }

  registrar(viagemId: number, etapa: Etapa, em: number, km: KmViagem | null): void {
    this.gravar([...this.todos(), { usuarioId: this.auth.usuario!.id, viagemId, etapa, em, km }]);
    this.enviar();
  }

  // Um por vez e na ordem dos toques. Sem internet ou com a API ocupada, tenta de novo depois
  enviar(): void {
    const registro = this.pendentes()[0];
    if (!registro || this.enviando) {
      return;
    }
    this.enviando = true;
    const haSegundos = Math.max(0, Math.round((Date.now() - registro.em) / 1000));
    this.service.registrar(registro.viagemId, registro.etapa, haSegundos, registro.km).subscribe({
      next: (viagem) => {
        this.enviando = false;
        this.falhou = false;
        this.gravar(this.todos().filter((r) => !this.igual(r, registro)));
        this.confirmada$.next(viagem);
        this.enviar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando = false;
        // 401: a sessão acabou; vai depois que ele entrar de novo
        if (e.status === 0 || e.status === 401 || e.status === 429 || e.status >= 500) {
          this.falhou = true;
          return;
        }
        // Os toques seguintes da mesma viagem dependiam deste
        this.gravar(this.todos().filter((r) => r.usuarioId !== registro.usuarioId || r.viagemId !== registro.viagemId));
        this.recusado$.next(textoErro(e));
        this.enviar();
      },
    });
  }

  private igual(a: Registro, b: Registro): boolean {
    return a.usuarioId === b.usuarioId && a.viagemId === b.viagemId && a.etapa === b.etapa;
  }

  private todos(): Registro[] {
    try {
      return JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    } catch {
      return [];
    }
  }

  private gravar(registros: Registro[]): void {
    localStorage.setItem(CHAVE, JSON.stringify(registros));
  }
}
