import { Component, inject, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable, tap } from 'rxjs';

import { Pagina } from '../../../../../model/pagina';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { agora, preenchido } from '../../../../../util/validacoes';
import { VIAS } from '../../../../constantes/medicacao';
import { NovaPrescricao } from '../../../../model/internacao';
import { Medicamento, ViaMedicacao } from '../../../../model/medicacao';
import { textoSaldo } from '../../../../util/saldo';
import { textoPrescricao } from '../../util/internacao';
import { MedicacaoService } from '../../../medicacao/medicacao.service';
import { InternacaoService } from '../../internacao.service';

const SE_PRECISAR = -1;
const DOSE_UNICA = 0;

// O que o médico prescreve para as próximas 24 horas; as doses saem sozinhas para a enfermagem
@Component({
  selector: 'app-prescricao-dia',
  imports: [BuscaSelectComponent, FormsModule, NgFor, NgIf],
  templateUrl: './prescricao-dia.component.html',
})
export class PrescricaoDiaComponent {
  private medicacaoService = inject(MedicacaoService);
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);

  internacaoId = input.required<number>();
  // A lista do dia: incluir e remover alteram a própria
  itens = input.required<NovaPrescricao[]>();

  vias = VIAS;
  textoPrescricao = textoPrescricao;
  textoSaldo = textoSaldo;
  frequencias = [
    { valor: 4, descricao: 'De 4 em 4 horas' }, { valor: 6, descricao: 'De 6 em 6 horas' }, { valor: 8, descricao: 'De 8 em 8 horas' },
    { valor: 12, descricao: 'De 12 em 12 horas' }, { valor: 24, descricao: 'Uma vez por dia' }, { valor: DOSE_UNICA, descricao: 'Dose única' },
    { valor: SE_PRECISAR, descricao: 'Se precisar' },
  ];
  intervalos = [4, 6, 8, 12, 24];

  private vistos = new Map<number, Medicamento>();
  buscar = (texto: string, pagina: number): Observable<Pagina<Medicamento>> => this.medicacaoService.medicamentos(texto, pagina)
    .pipe(tap((r) => r.content.forEach((m) => this.vistos.set(m.id, m))));
  rotulo = (m: Medicamento) => m.nome;

  produtoId: number | null = null;
  dose = '';
  via: ViaMedicacao | null = null;
  frequencia: number | null = null;
  primeiraEm = agora();
  condicao = '';
  intervalo: number | null = null;
  buscando = false;

  sePrecisar(): boolean {
    return this.frequencia === SE_PRECISAR;
  }

  escolhido(): Medicamento | undefined {
    return this.produtoId ? this.vistos.get(this.produtoId) : undefined;
  }

  repetido(): boolean {
    return !!this.produtoId && this.itens().some((i) => i.produtoId === this.produtoId && i.seNecessario === this.sePrecisar());
  }

  valido(): boolean {
    return !!this.escolhido() && preenchido(this.dose) && !!this.via && this.frequencia !== null && !this.repetido() && this.itens().length < 30
      && (this.sePrecisar() ? preenchido(this.condicao) && !!this.intervalo : !!this.primeiraEm);
  }

  // Digitado e ainda fora da lista: o dia não é salvo sem ele por engano
  emEdicao(): boolean {
    return !!this.produtoId || preenchido(this.dose);
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    const m = this.escolhido()!;
    const seNecessario = this.sePrecisar();
    this.itens().push({
      produtoId: m.id, medicamento: m.nome, dose: this.dose.trim(), via: this.via!, seNecessario,
      cadaHoras: seNecessario ? this.intervalo : this.frequencia || null, condicao: seNecessario ? this.condicao.trim() : null,
      primeiraEm: seNecessario ? null : this.primeiraEm,
    });
    this.limpar();
  }

  limpar(): void {
    this.produtoId = null;
    this.dose = '';
    this.via = null;
    this.frequencia = null;
    this.primeiraEm = agora();
    this.condicao = '';
    this.intervalo = null;
  }

  remover(indice: number): void {
    this.itens().splice(indice, 1);
  }

  repetir(): void {
    this.buscando = true;
    this.toast.limpar();
    this.internacaoService.repeticao(this.internacaoId()).subscribe({
      next: (sugestoes) => {
        const novas = sugestoes.filter((s) => !this.itens().some((i) => i.produtoId === s.produtoId && i.seNecessario === s.seNecessario));
        this.itens().push(...novas);
        this.toast.sucesso(novas.length ? 'Confira a lista e tire o que não vale mais. Nada foi salvo ainda.'
          : 'Não há nada para repetir agora: o que está valendo já cobre as próximas 24 horas.');
        this.buscando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.buscando = false;
      },
    });
  }
}
