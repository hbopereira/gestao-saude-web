import { Component, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { moduloDaRota, Modulo } from './constantes/modulos';
import { AuthService } from './seguranca/auth.service';
import { InatividadeService } from './seguranca/inatividade.service';
import { CabecalhoMotoristaComponent } from './templates/cabecalho-motorista/cabecalho-motorista.component';
import { MenuComponent } from './templates/menu/menu.component';
import { RodapeComponent } from './templates/rodape/rodape.component';
import { SairSemSalvarComponent } from './templates/sair-sem-salvar/sair-sem-salvar.component';
import { ToastComponent } from './templates/toast/toast.component';
import { ToastService } from './templates/toast/toast.service';

@Component({
  selector: 'app-root',
  imports: [CabecalhoMotoristaComponent, MenuComponent, NgIf, RodapeComponent, RouterOutlet, SairSemSalvarComponent, ToastComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  auth = inject(AuthService);
  inatividade = inject(InatividadeService);
  private router = inject(Router);

  constructor() {
    const toast = inject(ToastService);
    // O controle de inatividade só roda com alguém logado. O motorista passa horas na estrada: vale só o limite de 12 horas
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      // A mensagem é da tela que ficou para trás
      toast.limpar();
      if (this.auth.logado && !this.auth.soMotorista && !this.telaCheia) {
        this.inatividade.iniciar();
      } else {
        this.inatividade.parar();
      }
    });
  }

  // A TV não tem menu nem rodapé, mesmo se aberta por quem está com login
  get telaCheia(): boolean {
    return this.router.url.startsWith('/tv/');
  }

  // Aparece acima do título da tela e dá a cor dela
  get modulo(): Modulo | null {
    return moduloDaRota(this.router.url);
  }

  sair(): void {
    this.inatividade.parar();
    this.auth.sair();
  }
}
