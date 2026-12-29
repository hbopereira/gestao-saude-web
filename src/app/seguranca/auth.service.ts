import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, retry, shareReplay, tap, throwError, timer } from 'rxjs';

import { API_URL } from '../constantes/api';
import { MOTORISTA } from '../constantes/perfis';
import { UsuarioLogado } from '../model/usuario';

interface TokenResposta {
  accessToken: string;
  expiraEm: string;
  usuario: UsuarioLogado;
}

// Avisa as outras abas quando o usuário sai
const CHAVE_SAIDA = 'gestao-saude.saida';

// Guarda a sessão só em memória. O refresh token fica num cookie HttpOnly que o JavaScript não lê
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private url = `${API_URL}/auth`;

  usuario: UsuarioLogado | null = null;
  private token: string | null = null;
  private expiraEm = 0;
  private emitidoEm = 0;
  private renovacao: Observable<boolean> | null = null;

  constructor() {
    window.addEventListener('storage', (evento) => {
      if (evento.key === CHAVE_SAIDA && evento.newValue && this.usuario) {
        this.encerrar(JSON.parse(evento.newValue).motivo);
      }
    });
  }

  get logado(): boolean {
    return this.usuario !== null;
  }

  get accessToken(): string | null {
    return this.token;
  }

  // Momento em que o token atual foi recebido; usado para saber se houve atividade depois dele
  get tokenRecebidoEm(): number {
    return this.emitidoEm;
  }

  get tokenExpiraEm(): number {
    return this.expiraEm;
  }

  temPerfil(perfis: string[]): boolean {
    return !!this.usuario && perfis.some((p) => this.usuario!.perfis.includes(p));
  }

  // Unidade a que o usuário está ligado na farmácia; nula, cuida de todas
  get unidadeSaudeId(): number | null {
    return this.usuario?.unidadeSaudeId ?? null;
  }

  get satelites(): number[] {
    return this.usuario?.satelites ?? [];
  }

  // Se pode mexer no estoque de alguma destas unidades. A API confere de novo
  movimenta(...unidades: (number | undefined)[]): boolean {
    return this.unidadeSaudeId === null
      || unidades.some((id) => id !== undefined && (id === this.unidadeSaudeId || this.satelites.includes(id)));
  }

  // Usa só a tela do celular, sem menu, e fica conectado o dia todo
  get soMotorista(): boolean {
    return this.usuario?.perfis.length === 1 && this.temPerfil([MOTORISTA]);
  }

  // encerrarOutra: a pessoa já foi avisada de que está conectada em outro lugar e quer continuar
  entrar(login: string, senha: string, encerrarOutra = false): Observable<UsuarioLogado> {
    return this.http.post<TokenResposta>(`${this.url}/login`, { login, senha, encerrarOutra }).pipe(
      tap((r) => this.guardar(r)),
      map((r) => r.usuario),
    );
  }

  // A última renovação falhou porque a sessão acabou, e não porque a API estava ocupada ou fora do ar
  sessaoRecusada = false;

  // Quando esta sessão foi encerrada por um login em outro lugar; o login mostra o aviso
  substituidaEm: string | null = null;

  // Troca o refresh token por um novo access token. Chamadas simultâneas compartilham a mesma requisição
  renovar(): Observable<boolean> {
    if (!this.renovacao) {
      this.renovacao = this.http.post<TokenResposta>(`${this.url}/refresh`, {}).pipe(
        // Outra aba pode ter renovado no mesmo instante; o cookie novo chega logo em seguida
        retry({ count: 1, delay: (e: HttpErrorResponse) => (e.status === 401 && this.logado && !e.error?.substituidaEm ? timer(1000) : throwError(() => e)) }),
        tap((r) => this.guardar(r)),
        map(() => true),
        catchError((e: HttpErrorResponse) => {
          this.sessaoRecusada = e.status === 401;
          this.substituidaEm = e.error?.substituidaEm ?? null;
          return of(false);
        }),
        finalize(() => (this.renovacao = null)),
        shareReplay(1),
      );
    }
    return this.renovacao;
  }

  // Ao abrir ou recarregar a página, tenta recuperar a sessão pelo cookie
  restaurarSessao(): Promise<boolean> {
    return new Promise((resolve) => this.renovar().subscribe(resolve));
  }

  // Saída pedida pelo usuário ou por inatividade: encerra a sessão também na API e nas outras abas
  sair(motivo?: string): void {
    this.http.post(`${this.url}/logout`, {}).subscribe({ error: () => undefined });
    localStorage.setItem(CHAVE_SAIDA, JSON.stringify({ motivo, em: Date.now() }));
    this.encerrar(motivo);
  }

  // Limpa a sessão neste navegador e volta ao login
  encerrar(motivo?: string): void {
    const estavaLogado = this.logado;
    this.usuario = null;
    this.token = null;
    this.expiraEm = 0;
    if (estavaLogado || motivo) {
      this.router.navigate(['/login'], { queryParams: motivo ? { motivo } : {} });
    }
  }

  trocarSenha(senhaAtual: string, novaSenha: string): Observable<void> {
    return this.http.post<void>(`${this.url}/trocar-senha`, { senhaAtual, novaSenha }).pipe(
      tap(() => {
        if (this.usuario) {
          this.usuario = { ...this.usuario, trocarSenha: false };
        }
      }),
    );
  }

  private guardar(resposta: TokenResposta): void {
    this.token = resposta.accessToken;
    this.expiraEm = new Date(resposta.expiraEm).getTime();
    this.emitidoEm = Date.now();
    this.usuario = resposta.usuario;
    this.substituidaEm = null;
  }
}
