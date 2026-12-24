import { Component, DestroyRef, OnInit, TemplateRef, inject, input, output } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, interval } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { textoErro } from '../../../../../util/erros';
import { STATUS_MEDICACAO, descricaoVia } from '../../../../constantes/medicacao';
import { Medicacao } from '../../../../model/medicacao';
import { horaOuDia } from '../../../../util/tempo';
import { FiltroMedicacao, MedicacaoService } from '../../medicacao.service';

const ATUALIZAR_A_CADA = 15_000;

// Medicações da enfermagem ou de um atendimento; cada tela passa os próprios botões em [acoes]
@Component({
  selector: 'app-lista-medicacao',
  imports: [NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './lista-medicacao.component.html',
})
export class ListaMedicacaoComponent implements OnInit {
  private medicacaoService = inject(MedicacaoService);
  private destroyRef = inject(DestroyRef);

  filtro = input.required<FiltroMedicacao>();
  vazio = input('Nenhuma medicação');
  // Dentro da consulta o paciente já está escrito na tela
  comPaciente = input(true);
  acoes = input<TemplateRef<{ $implicit: Medicacao }>>();
  atualizada = output<number>();

  itens: Medicacao[] = [];
  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  horaOuDia = horaOuDia;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porId = (_: number, item: { id: number }) => item.id;
  descricaoVia = descricaoVia;
  status = (valor: string) => STATUS_MEDICACAO.find((s) => s.valor === valor);

  private busca?: Subscription;

  ngOnInit(): void {
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => this.busca?.unsubscribe());
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.medicacaoService.listar(this.pagina, this.tamanho, this.filtro()).subscribe({
      next: (resposta) => {
        this.itens = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
        this.erro = '';
        // A última página esvaziou enquanto a pessoa estava nela
        if (this.itens.length === 0 && this.pagina > 0) {
          this.irParaPagina(Math.max(0, this.totalPaginas - 1));
          return;
        }
        this.atualizada.emit(this.totalRegistros);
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

  colunas(): number {
    return 2 + (this.comPaciente() ? 1 : 0) + (this.acoes() ? 1 : 0);
  }
}
