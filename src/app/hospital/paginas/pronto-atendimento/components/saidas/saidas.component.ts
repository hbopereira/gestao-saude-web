import { Component, DestroyRef, OnInit, TemplateRef, inject, input } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { atualizarSempre } from '../../../../../util/atualizacao';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { ItemSaida } from '../../../../model/alta';
import { horaOuDia } from '../../../../util/tempo';
import { AtendimentoService } from '../../atendimento.service';

const ATUALIZAR_A_CADA = 60_000;

// Quem teve alta ou foi transferido desde ontem, com a chegada da ambulância ao destino.
// Cada tela passa os próprios botões em [acoes]
@Component({
  selector: 'app-saidas',
  imports: [NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './saidas.component.html',
})
export class SaidasComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private destroyRef = inject(DestroyRef);

  acoes = input<TemplateRef<{ $implicit: ItemSaida }>>();

  lista = new ListaPaginada<ItemSaida>((pagina, tamanho) => this.atendimentoService.saidas(pagina, tamanho));

  horaOuDia = horaOuDia;
  porId = (_: number, item: { id: number }) => item.id;

  ngOnInit(): void {
    this.carregar();
    atualizarSempre(ATUALIZAR_A_CADA, this.destroyRef, () => this.carregar());
  }

  carregar(): void {
    this.lista.carregar();
  }
}
