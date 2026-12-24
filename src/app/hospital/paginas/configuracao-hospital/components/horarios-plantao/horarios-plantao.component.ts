import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ConfiguracaoInternacaoService } from '../../configuracao-internacao.service';

@Component({
  selector: 'app-horarios-plantao',
  imports: [FormsModule, NgIf],
  templateUrl: './horarios-plantao.component.html',
})
export class HorariosPlantaoComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoInternacaoService);
  private toast = inject(ToastService);

  dia = '';
  noite = '';
  salvando = false;

  ngOnInit(): void {
    this.configuracaoService.plantoes().subscribe({
      next: (p) => {
        this.dia = p.dia.substring(0, 5);
        this.noite = p.noite.substring(0, 5);
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  foraDeOrdem(): boolean {
    return !!this.dia && !!this.noite && this.dia >= this.noite;
  }

  salvar(): void {
    if (!this.dia || !this.noite || this.foraDeOrdem() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.configuracaoService.mudarPlantoes({ dia: this.dia, noite: this.noite }).subscribe({
      next: () => {
        this.toast.sucesso('Horários dos plantões atualizados.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
