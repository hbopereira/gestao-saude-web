import { Component, effect, inject, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ConfiguracaoHospitalService, UnidadeEstoque } from '../../configuracao-hospital.service';

// De qual farmácia satélite a medicação costuma sair
@Component({
  selector: 'app-satelite-padrao',
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './satelite-padrao.component.html',
})
export class SatelitePadraoComponent {
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private toast = inject(ToastService);

  // A unidade já salva: quando muda, as satélites são outras
  unidadeId = input.required<number>();

  satelites: UnidadeEstoque[] = [];
  padraoId: number | null = null;
  carregada = false;
  salvando = false;

  constructor() {
    effect((limpar) => {
      this.unidadeId();
      const consulta = this.configuracaoService.satelites().subscribe({
        next: (r) => {
          this.satelites = r.satelites;
          this.padraoId = r.padraoId;
          this.carregada = true;
        },
        error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
      });
      limpar(() => consulta.unsubscribe());
    });
  }

  nomes(): string {
    return this.satelites.map((s) => s.nome).join(', ');
  }

  salvar(): void {
    if (!this.padraoId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.configuracaoService.escolherSatelitePadrao(this.padraoId).subscribe({
      next: () => {
        this.toast.sucesso('Farmácia satélite atualizada.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
