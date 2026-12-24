import { Component, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ToastService } from '../../templates/toast/toast.service';
import { AuthService } from '../../seguranca/auth.service';
import { ErroCampoDirective } from '../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../util/erros';

export const SENHA_MINIMO = 8;
export const SENHA_MAXIMO = 72;

@Component({
  selector: 'app-trocar-senha',
  imports: [ErroCampoDirective, FormsModule, NgIf],
  templateUrl: './trocar-senha.component.html',
})
export class TrocarSenhaComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  senhaAtual = '';
  novaSenha = '';
  confirmacao = '';
  salvando = false;
  campos: CamposComErro = {};

  tamanhoValido(): boolean {
    return this.novaSenha.length >= SENHA_MINIMO && this.novaSenha.length <= SENHA_MAXIMO;
  }

  confirmacaoConfere(): boolean {
    return this.novaSenha === this.confirmacao;
  }

  formValido(): boolean {
    return !!this.senhaAtual && this.tamanhoValido() && this.confirmacaoConfere() && this.novaSenha !== this.senhaAtual;
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    const obrigatoria = this.auth.usuario?.trocarSenha;
    this.auth.trocarSenha(this.senhaAtual, this.novaSenha).subscribe({
      next: () => {
        this.salvando = false;
        this.senhaAtual = this.novaSenha = this.confirmacao = '';
        if (obrigatoria) {
          this.router.navigateByUrl('/');
        } else {
          this.toast.sucesso('Senha alterada.');
        }
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
