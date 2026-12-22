import { Injectable, NgZone, inject } from '@angular/core';

import { AuthService } from './auth.service';

const MINUTO = 60_000;
export const LIMITE_INATIVIDADE = 30 * MINUTO;
export const AVISO_ANTES = MINUTO;

// Compartilhada entre as abas, para uma aba em uso manter as outras abertas
const CHAVE_ATIVIDADE = 'gestao-saude.ultima-atividade';
const EVENTOS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];

// Encerra a sessão após 30 minutos sem uso e renova o token só enquanto o usuário estiver ativo
@Injectable({ providedIn: 'root' })
export class InatividadeService {
  private auth = inject(AuthService);
  private zone = inject(NgZone);

  aviso = false;
  segundosRestantes = 0;

  private ultimaGravacao = 0;
  private intervalo: ReturnType<typeof setInterval> | null = null;
  private registrar = () => this.registrarAtividade();

  iniciar(): void {
    if (this.intervalo) {
      return;
    }
    this.registrarAtividade(true);
    // Fora da zona do Angular: os eventos de mouse não disparam atualização de tela
    this.zone.runOutsideAngular(() => {
      EVENTOS.forEach((e) => document.addEventListener(e, this.registrar, { passive: true }));
      this.intervalo = setInterval(() => this.verificar(), 5000);
    });
  }

  parar(): void {
    EVENTOS.forEach((e) => document.removeEventListener(e, this.registrar));
    if (this.intervalo) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
    this.zone.run(() => (this.aviso = false));
  }

  // Ignora movimentos enquanto o aviso está aberto: só o botão "Continuar conectado" conta
  registrarAtividade(forcar = false): void {
    if (this.aviso && !forcar) {
      return;
    }
    const agora = Date.now();
    if (forcar || agora - this.ultimaGravacao > 5000) {
      this.ultimaGravacao = agora;
      localStorage.setItem(CHAVE_ATIVIDADE, String(agora));
    }
  }

  continuar(): void {
    this.zone.run(() => (this.aviso = false));
    this.registrarAtividade(true);
  }

  ultimaAtividade(): number {
    return Number(localStorage.getItem(CHAVE_ATIVIDADE)) || Date.now();
  }

  verificar(agora = Date.now()): void {
    if (!this.auth.logado) {
      return;
    }
    const inativo = agora - this.ultimaAtividade();
    if (inativo >= LIMITE_INATIVIDADE) {
      this.zone.run(() => {
        this.parar();
        this.auth.sair('inatividade');
      });
      return;
    }
    const mostrarAviso = inativo >= LIMITE_INATIVIDADE - AVISO_ANTES;
    const segundos = Math.ceil((LIMITE_INATIVIDADE - inativo) / 1000);
    if (mostrarAviso !== this.aviso || (mostrarAviso && segundos !== this.segundosRestantes)) {
      this.zone.run(() => {
        this.aviso = mostrarAviso;
        this.segundosRestantes = segundos;
      });
    }
    // Token perto de vencer e houve uso desde que ele foi emitido: renova
    const venceLogo = this.auth.tokenExpiraEm - agora < MINUTO;
    if (venceLogo && this.ultimaAtividade() > this.auth.tokenRecebidoEm) {
      this.zone.run(() => this.auth.renovar().subscribe());
    }
  }
}
