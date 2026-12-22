import { Component, inject } from '@angular/core';
import { NgIf } from '@angular/common';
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
  imports: [FormsModule, NgIf],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private rota = inject(ActivatedRoute);

  login = '';
  senha = '';
  entrando = false;
  erro = '';
  aviso = MOTIVOS[this.rota.snapshot.queryParamMap.get('motivo') ?? ''] ?? '';

  entrar(): void {
    if (!this.login.trim() || !this.senha || this.entrando) {
      return;
    }
    this.entrando = true;
    this.erro = '';
    this.aviso = '';
    this.auth.entrar(this.login, this.senha).subscribe({
      next: (usuario) => {
        const retorno = this.rota.snapshot.queryParamMap.get('retorno');
        // Só aceita caminhos internos, para o link de retorno não levar a outro site
        const destino = retorno && retorno.startsWith('/') && !retorno.startsWith('//') ? retorno : '/';
        this.router.navigateByUrl(usuario.trocarSenha ? '/trocar-senha' : destino);
      },
      error: (e: HttpErrorResponse) => {
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.senha = '';
        this.entrando = false;
      },
    });
  }
}
