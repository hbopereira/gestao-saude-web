import { Component, inject, input, output, viewChild } from '@angular/core';
import { NgFor } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje, preenchido } from '../../../../../util/validacoes';
import { Dia, FichaInternacao } from '../../../../model/internacao';
import { InternacaoService } from '../../internacao.service';
import { PrescricaoDiaComponent } from '../prescricao-dia/prescricao-dia.component';

// O que o médico registra no dia: como o paciente está, os cuidados e a prescrição
@Component({
  selector: 'app-dia-internacao',
  imports: [FormsModule, NgFor, PrescricaoDiaComponent],
  templateUrl: './dia-internacao.component.html',
})
export class DiaInternacaoComponent {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);
  private prescricaoDia = viewChild(PrescricaoDiaComponent);

  ficha = input.required<FichaInternacao>();
  // Fica com a tela: o que está digitado não se perde quando a ficha é buscada de novo
  dia = input.required<Dia>();
  salvo = output<void>();

  horasSinais = [1, 2, 4, 6, 8, 12, 24];
  hoje = hoje();
  salvando = false;

  constructor() {
    avisarAoSair(() => this.mudou() || !!this.prescricaoDia()?.emEdicao());
  }

  // Alta prevista que já passou: precisa de uma data nova ou de ficar vazia
  altaVencida(): boolean {
    return !!this.dia().altaPrevista && this.dia().altaPrevista! < this.hoje;
  }

  mudou(): boolean {
    const d = this.dia();
    const f = this.ficha();
    return preenchido(d.evolucao) || d.prescricoes.length > 0 || d.cuidados.trim() !== (f.cuidados ?? '')
      || d.sinaisCadaHoras !== f.sinaisCadaHoras || (d.altaPrevista || null) !== f.altaPrevista;
  }

  valido(): boolean {
    return !this.salvando && !this.altaVencida() && this.mudou() && !this.prescricaoDia()?.emEdicao();
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.internacaoService.salvarDia(this.ficha().id, this.dia()).subscribe({
      next: () => {
        this.toast.sucesso('Salvo. A enfermagem já vê o que mudou.');
        this.salvando = false;
        this.salvo.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
