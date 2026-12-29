import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { formatarCns, formatarTelefone } from '../../../../../util/validacoes';
import { CARATER_ATENDIMENTO, ENTIDADE } from '../../constantes/ficha-papel';
import { FichaImpressa } from '../../../../model/atendimento';
import { temAlergia } from '../../util/alergia';
import { idade } from '../../../../util/tempo';
import { AtendimentoService } from '../../atendimento.service';

const MAIORIDADE = 18;

// Ficha de urgência no papel, para quando o médico não usa o computador. Metade preenchida, metade para ele escrever
@Component({
  selector: 'app-ficha-impressa',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './ficha-impressa.component.html',
  styleUrl: './ficha-impressa.component.css',
})
export class FichaImpressaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  atendimentoId = input.required<number>();
  // Impressa pela recepção: o que é da triagem sai em branco
  daRecepcao = input(false);
  fechada = output<void>();

  dados: FichaImpressa | null = null;
  alergico: boolean | null = null;
  responsavel = '';

  entidade = ENTIDADE;
  carater = CARATER_ATENDIMENTO;
  encaminhamentos = ['Alta', 'Internação', 'P/ amb. do SUS', 'Óbito'];
  idade = idade;
  formatarCns = formatarCns;
  formatarTelefone = formatarTelefone;

  ngOnInit(): void {
    const id = this.atendimentoId();
    (this.daRecepcao() ? this.atendimentoService.fichaRecepcao(id) : this.atendimentoService.fichaImpressa(id)).subscribe({
      next: (dados) => {
        this.dados = dados;
        this.alergico = temAlergia(dados.alergias);
        this.responsavel = this.menor(dados.dataNascimento) ? dados.nomeMae ?? '' : '';
        window.scrollTo({ top: 0 });
        afterNextRender(() => this.imprimir(), { injector: this.injector });
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.fechada.emit();
      },
    });
  }

  imprimir(): void {
    window.print();
  }

  linhas(quantas: number): number[] {
    return Array.from({ length: quantas }, (_, i) => i);
  }

  private menor(nascimento: string): boolean {
    const [ano, mes, dia] = nascimento.split('-').map(Number);
    return new Date(ano + MAIORIDADE, mes - 1, dia) > new Date();
  }
}
