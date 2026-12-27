import { Component, OnInit, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { FichaInternacao, Prescricao } from '../../../../model/internacao';
import { textoPrescricao } from '../../../../util/internacao';
import { InternacaoService } from '../../internacao.service';

// Os cuidados e os medicamentos que estão valendo; o médico suspende por aqui
@Component({
  selector: 'app-prescricoes-valendo',
  imports: [DatePipe, EstornoComponent, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './prescricoes-valendo.component.html',
})
export class PrescricoesValendoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);

  ficha = input.required<FichaInternacao>();
  podeSuspender = input.required<boolean>();
  // A tela atualiza também as doses e os registros
  suspensa = output<void>();

  prescricoes = new ListaPaginada<Prescricao>((p, t) => this.internacaoService.prescricoes(this.ficha().id, p, t), 10);
  suspendendo: Prescricao | null = null;
  salvando = false;
  erroSuspensao = '';

  textoPrescricao = textoPrescricao;
  porId = (_: number, item: { id: number }) => item.id;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.prescricoes.carregar();
  }

  suspender(motivo: string): void {
    this.salvando = true;
    this.erroSuspensao = '';
    this.internacaoService.suspenderPrescricao(this.suspendendo!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`${this.suspendendo!.medicamento} suspenso. As próximas doses saíram da lista da enfermagem.`);
        this.salvando = false;
        this.suspendendo = null;
        this.suspensa.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erroSuspensao = textoErro(e);
        this.salvando = false;
      },
    });
  }

  abrirSuspensao(prescricao: Prescricao): void {
    this.erroSuspensao = '';
    this.suspendendo = prescricao;
  }
}
