import { Component, DestroyRef, OnInit, TemplateRef, inject, input } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, interval } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { textoErro } from '../../../../../util/erros';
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

  itens: ItemSaida[] = [];
  pagina = 0;
  tamanho = 5;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  horaOuDia = horaOuDia;
  porId = (_: number, item: { id: number }) => item.id;
  private busca?: Subscription;

  ngOnInit(): void {
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => this.busca?.unsubscribe());
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.atendimentoService.saidas(this.pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.itens = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
        this.erro = '';
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }
}
