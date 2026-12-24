import { Component, inject, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';

import { Pagina } from '../../../../../model/pagina';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje, inteiroPositivo, preenchido } from '../../../../../util/validacoes';
import { Alta, ItemReceita, Posto } from '../../../../model/alta';
import { Medicamento } from '../../../../model/medicacao';
import { RetornoService } from '../../../retorno/retorno.service';
import { AtendimentoService } from '../../atendimento.service';

// O que o paciente leva para casa e quem o acompanha depois
@Component({
  selector: 'app-alta',
  imports: [BuscaSelectComponent, FormsModule, NgFor, NgIf],
  templateUrl: './alta.component.html',
})
export class AltaComponent {
  private atendimentoService = inject(AtendimentoService);
  private retornoService = inject(RetornoService);
  private toast = inject(ToastService);

  // Os campos alteram o próprio objeto da consulta
  dados = input.required<Alta>();
  alergias = input<string | null>(null);

  hoje = hoje();
  opcoes: { valor: NonNullable<Alta['volta']>; descricao: string }[] = [
    { valor: 'POSTO', descricao: 'Sim, no posto de saúde' },
    { valor: 'HOSPITAL', descricao: 'Sim, no hospital' },
    { valor: 'NAO', descricao: 'Não precisa' },
  ];

  // Saldo dos que já apareceram na busca
  private vistos = new Map<number, Medicamento>();
  buscar = (texto: string, pagina: number): Observable<Pagina<Medicamento>> =>
    this.atendimentoService.medicamentosParaCasa(texto, pagina)
      .pipe(tap((r) => r.content.forEach((m) => this.vistos.set(m.id, m))));
  rotulo = (m: Medicamento) => m.nome;

  buscarPostos = (texto: string, pagina: number) => this.retornoService.postos(texto, pagina);
  rotuloPosto = (p: Posto) => p.nome;
  postoUnico: Posto | null = null;

  foraDaLista = false;
  produtoId: number | null = null;
  nome = '';
  comoUsar = '';
  dias: number | null = null;
  quantidade: number | null = null;

  escolhido(): Medicamento | undefined {
    return this.produtoId ? this.vistos.get(this.produtoId) : undefined;
  }

  selo(item: ItemReceita): { texto: string; classe: string } | null {
    if (!item.produtoId) {
      return { texto: 'Fora da lista da farmácia', classe: 'text-bg-secondary' };
    }
    const visto = this.vistos.get(item.produtoId);
    return !visto ? null : visto.saldo > 0 ? { texto: 'Tem na farmácia', classe: 'text-bg-success' }
      : { texto: 'Sem estoque hoje', classe: 'text-bg-warning' };
  }

  repetido(): boolean {
    return !!this.produtoId && this.dados().receita.some((i) => i.produtoId === this.produtoId);
  }

  valido(): boolean {
    return (this.foraDaLista ? preenchido(this.nome) : !!this.escolhido()) && !this.repetido() && preenchido(this.comoUsar)
      && inteiroPositivo(this.quantidade) && this.quantidade! <= 9999
      && (this.dias === null || (inteiroPositivo(this.dias) && this.dias <= 365)) && this.dados().receita.length < 20;
  }

  // Digitado e ainda fora da receita: a alta não sai sem ele por engano
  emEdicao(): boolean {
    return !!this.produtoId || preenchido(this.nome) || preenchido(this.comoUsar);
  }

  trocarModo(): void {
    this.foraDaLista = !this.foraDaLista;
    this.produtoId = null;
    this.nome = '';
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    this.dados().receita.push({
      produtoId: this.produtoId, medicamento: this.escolhido()?.nome ?? this.nome.trim(), comoUsar: this.comoUsar.trim(),
      dias: this.dias, quantidade: this.quantidade!,
    });
    this.limpar();
  }

  limpar(): void {
    this.foraDaLista = false;
    this.produtoId = null;
    this.nome = '';
    this.comoUsar = '';
    this.dias = null;
    this.quantidade = null;
  }

  remover(indice: number): void {
    this.dados().receita.splice(indice, 1);
  }

  // Quando só há um posto, ele já vem escolhido
  escolherVolta(volta: Alta['volta']): void {
    const alta = this.dados();
    alta.volta = volta;
    if (volta !== 'POSTO' || alta.unidadeSaudeId) {
      return;
    }
    this.retornoService.postos('', 0).subscribe({
      next: (r) => {
        if (r.page.totalElements === 1 && !alta.unidadeSaudeId) {
          this.postoUnico = r.content[0];
          alta.unidadeSaudeId = this.postoUnico.id;
        }
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }
}
