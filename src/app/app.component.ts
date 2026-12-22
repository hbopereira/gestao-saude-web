import { Component, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from './seguranca/auth.service';
import { InatividadeService } from './seguranca/inatividade.service';
import { MenuComponent } from './templates/menu/menu.component';
import { RodapeComponent } from './templates/rodape/rodape.component';

@Component({
  selector: 'app-root',
  imports: [MenuComponent, NgIf, RodapeComponent, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  auth = inject(AuthService);
  inatividade = inject(InatividadeService);

  constructor() {
    // O controle de inatividade só roda com alguém logado
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      if (this.auth.logado) {
        this.inatividade.iniciar();
      } else {
        this.inatividade.parar();
      }
    });
  }

  sair(): void {
    this.inatividade.parar();
    this.auth.sair();
  }
}
