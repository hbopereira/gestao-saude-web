import { Component, HostListener, Injector, afterNextRender, inject } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../seguranca/auth.service';

const MOTIVOS: Record<string, string> = {
  inatividade: 'Sessão encerrada por inatividade.',
  expirada: 'Sua sessão expirou. Entre novamente.',
};

@Component({
  selector: 'app-login',
  imports: [DatePipe, FormsModule, NgIf],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private rota = inject(ActivatedRoute);
  private injector = inject(Injector);

  login = '';
  senha = '';
  mostrarSenha = false;
  entrando = false;
  erro = '';
  // Entraram com este usuário em outro lugar
  substituidaEm = this.auth.substituidaEm;
  aviso = this.substituidaEm ? '' : MOTIVOS[this.rota.snapshot.queryParamMap.get('motivo') ?? ''] ?? '';

  // Já conectado em outro lugar: pergunta se quer encerrar aquela sessão
  conectadoDesde: string | null = null;

  entrar(encerrarOutra = false): void {
    if (!this.login.trim() || !this.senha || this.entrando) {
      return;
    }
    this.entrando = true;
    this.erro = '';
    this.aviso = '';
    this.substituidaEm = null;
    this.auth.entrar(this.login, this.senha, encerrarOutra).subscribe({
      next: (usuario) => {
        const retorno = this.rota.snapshot.queryParamMap.get('retorno');
        // Só aceita caminhos internos, para o link de retorno não levar a outro site
        const destino = retorno && retorno.startsWith('/') && !retorno.startsWith('//') ? retorno : '/';
        this.router.navigateByUrl(usuario.trocarSenha ? '/trocar-senha' : destino);
      },
      error: (e: HttpErrorResponse) => {
        if (e.status === 409 && e.error?.conectadoDesde) {
          this.conectadoDesde = e.error.conectadoDesde;
          this.entrando = false;
          // A janela só existe depois que a tela é redesenhada
          afterNextRender(() => document.getElementById('cancelarTroca')?.focus(), { injector: this.injector });
          return;
        }
        this.conectadoDesde = null;
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.senha = '';
        this.entrando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  cancelarTroca(): void {
    if (this.conectadoDesde && !this.entrando) {
      this.conectadoDesde = null;
      this.senha = '';
    }
  }
}
