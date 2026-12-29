import { Component, inject, input, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';

import { Pagina } from '../../../../../model/pagina';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { preenchido } from '../../../../../util/validacoes';
import { VIAS, descricaoVia } from '../../../../constantes/medicacao';
import { Medicamento, MedicamentoPapel, Prescricao, ViaMedicacao } from '../../../../model/medicacao';
import { textoSaldo } from '../../../../util/saldo';
import { EscolherLoteComponent } from '../../../medicacao/components/escolher-lote/escolher-lote.component';
import { MedicacaoService } from '../../../medicacao/medicacao.service';

// O que o médico manda aplicar no hospital. Sem estoque ele prescreve do mesmo jeito, só é avisado.
// Ao copiar da folha (comBaixa), o que já foi aplicado, com o lote de onde saiu
@Component({
  selector: 'app-prescricao',
  imports: [BuscaSelectComponent, EscolherLoteComponent, FormsModule, NgFor, NgIf],
  templateUrl: './prescricao.component.html',
})
export class PrescricaoComponent {
  private medicacaoService = inject(MedicacaoService);

  // A lista da consulta: incluir e remover alteram a própria
  itens = input.required<(Prescricao | MedicamentoPapel)[]>();
  alergias = input<string | null>(null);
  comBaixa = input(false);
  // Na tela larga, dentro de meia tela
  coluna = input(false);

  private escolhaLote = viewChild(EscolherLoteComponent);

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
    return !!this.escolhido() && preenchido(this.dose) && !!this.via && this.itens().length < 30
      && (!this.comBaixa() || !!this.escolhaLote()?.valido());
  }

  textoSaida(p: Prescricao | MedicamentoPapel): string {
    return !('loteId' in p) ? '' : p.loteId ? `. Lote ${p.lote}, quantidade ${p.quantidade}` : '. Sem baixa no estoque';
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
    const lote = this.escolhaLote();
    this.itens().push({
      produtoId: m.id, medicamento: m.nome, dose: this.dose.trim(), via: this.via!,
      ...(this.comBaixa() && lote && { ...lote.saida(), lote: lote.numeroDoLote() }),
    });
    this.produtoId = null;
    this.dose = '';
    this.via = null;
  }

  remover(indice: number): void {
    this.itens().splice(indice, 1);
  }
}
