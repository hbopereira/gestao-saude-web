import { Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { ConfiguracaoHospitalService } from '../../configuracao-hospital.service';

const MAXIMO_DIAS = 365;

@Component({
  selector: 'app-prazo-exame',
  imports: [FormsModule],
  templateUrl: './prazo-exame.component.html',
})
export class PrazoExameComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private toast = inject(ToastService);

  dias: number | null = null;
  salvando = false;

  ngOnInit(): void {
    this.configuracaoService.prazoExame().subscribe({
      next: (dias) => (this.dias = dias),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  valido(): boolean {
    return inteiroPositivo(this.dias) && this.dias! <= MAXIMO_DIAS && !this.salvando;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.configuracaoService.alterarPrazoExame(this.dias!).subscribe({
      next: () => {
        this.toast.sucesso('Prazo atualizado. Vale para os próximos pedidos e altas.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
