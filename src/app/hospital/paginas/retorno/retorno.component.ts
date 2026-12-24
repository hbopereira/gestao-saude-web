import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { tap } from 'rxjs';

import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { Posto } from '../../model/alta';
import { ListaRetornoComponent } from './components/lista-retorno/lista-retorno.component';
import { RetornoService } from './retorno.service';

const CHAVE_POSTO = 'gestao-saude.posto-acompanhar';

// Tela do posto de saúde: quem teve alta do hospital e precisa ser visto
@Component({
  selector: 'app-retorno',
  imports: [BuscaSelectComponent, FormsModule, ListaRetornoComponent],
  templateUrl: './retorno.component.html',
})
export class RetornoComponent {
  private retornoService = inject(RetornoService);

  private vistos = new Map<number, Posto>();
  // O navegador lembra o posto deste computador
  posto: Posto | null = JSON.parse(localStorage.getItem(CHAVE_POSTO) ?? 'null');
  postoId: number | null = this.posto?.id ?? null;

  buscarPostos = (texto: string, pagina: number) => this.retornoService.postos(texto, pagina)
    .pipe(tap((r) => r.content.forEach((p) => this.vistos.set(p.id, p))));
  rotuloPosto = (p: Posto) => p.nome;

  escolherPosto(id: number | null): void {
    this.postoId = id;
    const posto = id ? this.vistos.get(id) : null;
    if (posto) {
      localStorage.setItem(CHAVE_POSTO, JSON.stringify({ id: posto.id, nome: posto.nome }));
    } else {
      localStorage.removeItem(CHAVE_POSTO);
    }
  }
}
