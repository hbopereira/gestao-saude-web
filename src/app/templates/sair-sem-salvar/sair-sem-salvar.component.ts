import { Component, inject } from '@angular/core';
import { NgIf } from '@angular/common';

import { JanelaComponent } from '../janela/janela.component';
import { SairSemSalvarService } from './sair-sem-salvar.service';

// A pergunta feita ao sair de uma tela com algo digitado e não salvo. Fica uma só, no AppComponent
@Component({
  selector: 'app-sair-sem-salvar',
  imports: [JanelaComponent, NgIf],
  templateUrl: './sair-sem-salvar.component.html',
})
export class SairSemSalvarComponent {
  saida = inject(SairSemSalvarService);
}
