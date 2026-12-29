import { Component, inject, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';

import { Pagina } from '../../../../../model/pagina';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { preenchido } from '../../../../../util/validacoes';
import { VIAS, descricaoVia } from '../../../../constantes/medicacao';
import { Medicamento, Prescricao, ViaMedicacao } from '../../../../model/medicacao';
import { textoSaldo } from '../../../../util/saldo';
import { MedicacaoService } from '../../../medicacao/medicacao.service';

// O que o médico manda aplicar no hospital. Sem estoque ele prescreve do mesmo jeito, só é avisado
@Component({
  selector: 'app-prescricao',
  imports: [BuscaSelectComponent, FormsModule, NgFor, NgIf],
  templateUrl: './prescricao.component.html',
})
export class PrescricaoComponent {
  private medicacaoService = inject(MedicacaoService);

  // A lista da consulta: incluir e remover alteram a própria
  itens = input.required<Prescricao[]>();
  alergias = input<string | null>(null);

  vias = VIAS;
  descricaoVia = descricaoVia;
  textoSaldo = textoSaldo;

  private vistos = new Map<number, Medicamento>();
  buscar = (texto: string, pagina: number): Observable<Pagina<Medicamento>> => this.medicacaoService.medicamentos(texto, pagina)
    .pipe(tap((r) => r.content.forEach((m) => this.vistos.set(m.id, m))));
  rotulo = (m: Medicamento) => m.nome;

  produtoId: number | null = null;
  dose = '';
  via: ViaMedicacao | null = null;

  escolhido(): Medicamento | undefined {
    return this.produtoId ? this.vistos.get(this.produtoId) : undefined;
  }

  valido(): boolean {
    return !!this.escolhido() && preenchido(this.dose) && !!this.via && this.itens().length < 30;
  }

  // Digitado mas ainda fora da lista: a consulta não pode ser concluída sem ele por engano
  emEdicao(): boolean {
    return !!this.produtoId || preenchido(this.dose);
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    const m = this.escolhido()!;
    this.itens().push({ produtoId: m.id, medicamento: m.nome, dose: this.dose.trim(), via: this.via! });
    this.produtoId = null;
    this.dose = '';
    this.via = null;
  }

  remover(indice: number): void {
    this.itens().splice(indice, 1);
  }
}
