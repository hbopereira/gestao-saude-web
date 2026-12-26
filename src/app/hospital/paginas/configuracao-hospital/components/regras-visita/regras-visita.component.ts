import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { VisitaService } from '../../../visita/visita.service';

const MAXIMO_VISITANTES = 20;

@Component({
  selector: 'app-regras-visita',
  imports: [FormsModule, NgIf],
  templateUrl: './regras-visita.component.html',
})
export class RegrasVisitaComponent implements OnInit {
  private visitaService = inject(VisitaService);
  private toast = inject(ToastService);

  inicio = '';
  fim = '';
  visitantes: number | null = null;
  salvando = false;

  ngOnInit(): void {
    this.visitaService.regras().subscribe({
      next: (r) => {
        this.inicio = r.inicio?.substring(0, 5) ?? '';
        this.fim = r.fim?.substring(0, 5) ?? '';
        this.visitantes = r.visitantes;
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  horarioValido(): boolean {
    return (!this.inicio && !this.fim) || (!!this.inicio && !!this.fim && this.inicio < this.fim);
  }

  valido(): boolean {
    return !this.salvando && this.horarioValido() && inteiroPositivo(this.visitantes) && this.visitantes! <= MAXIMO_VISITANTES;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.visitaService.mudarRegras({ inicio: this.inicio || null, fim: this.fim || null, visitantes: this.visitantes! }).subscribe({
      next: () => {
        this.toast.sucesso('Regras de visita atualizadas.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
