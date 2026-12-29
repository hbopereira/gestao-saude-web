import { Component, inject, viewChildren } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { hoje } from '../../../util/validacoes';
import { Medicacao } from '../../model/medicacao';
import { AplicarMedicacaoComponent } from './components/aplicar-medicacao/aplicar-medicacao.component';
import { DesfazerAplicacaoComponent } from './components/desfazer-aplicacao/desfazer-aplicacao.component';
import { ListaMedicacaoComponent } from './components/lista-medicacao/lista-medicacao.component';
import { FiltroMedicacao, MedicacaoService } from './medicacao.service';

// Tela da enfermagem: o que falta aplicar e o que já foi feito
@Component({
  selector: 'app-medicacao',
  imports: [AplicarMedicacaoComponent, DesfazerAplicacaoComponent, EstornoComponent, ListaMedicacaoComponent, NgIf],
  templateUrl: './medicacao.component.html',
})
export class MedicacaoComponent {
  private medicacaoService = inject(MedicacaoService);
  private toast = inject(ToastService);

  private listas = viewChildren(ListaMedicacaoComponent);

  pendentes: FiltroMedicacao = { status: ['PENDENTE'] };
  // Desde ontem, para o plantão da noite não perder a lista à meia-noite
  concluidas: FiltroMedicacao = { status: ['APLICADA', 'NAO_APLICADA', 'SUSPENSA', 'DESFEITA'], desde: ontem() };

  aplicando: Medicacao | null = null;
  recusando: Medicacao | null = null;
  desfazendo: Medicacao | null = null;
  salvando = false;
  erro = '';

  aplicada(): void {
    this.toast.sucesso(`${this.aplicando!.medicamento} aplicado em ${this.aplicando!.pacienteNome}.`);
    this.aplicando = null;
    this.atualizar();
  }

  desfeita(): void {
    this.desfazendo = null;
    this.atualizar();
  }

  abrirRecusa(medicacao: Medicacao): void {
    this.erro = '';
    this.recusando = medicacao;
  }

  naoAplicar(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.medicacaoService.naoAplicar(this.recusando!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso('Registrado como não aplicado. O estoque não mudou.');
        this.salvando = false;
        this.recusando = null;
        this.atualizar();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  private atualizar(): void {
    this.listas().forEach((lista) => lista.carregar());
  }
}

function ontem(): string {
  const dia = new Date(`${hoje()}T12:00`);
  dia.setDate(dia.getDate() - 1);
  return dia.toLocaleDateString('sv-SE');
}
