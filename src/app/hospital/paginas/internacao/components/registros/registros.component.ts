import { Component, OnChanges, inject, input, output } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../../../seguranca/auth.service';
import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { Evolucao, SinaisMedidos } from '../../../../model/internacao';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { horaOuDia } from '../../../../util/tempo';
import { InternacaoService } from '../../internacao.service';

// Os sinais da enfermagem e as evoluções do médico. O que foi anulado continua na lista, riscado
@Component({
  selector: 'app-registros',
  imports: [DecimalPipe, EstornoComponent, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './registros.component.html',
})
export class RegistrosComponent implements OnChanges {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);

  internacaoId = input.required<number>();
  aberta = input(true);
  // Anular um sinal pode apagar o alerta
  mudou = output<void>();

  usuarioId = inject(AuthService).usuario?.id;
  horaOuDia = horaOuDia;
  porId = (_: number, item: { id: number }) => item.id;

  sinais = new ListaPaginada<SinaisMedidos>((p, t) => this.internacaoService.sinais(this.internacaoId(), p, t), 5);
  evolucoes = new ListaPaginada<Evolucao>((p, t) => this.internacaoService.evolucoes(this.internacaoId(), p, t), 5);

  anulando: { id: number; sinais: boolean } | null = null;
  salvando = false;
  erro = '';

  ngOnChanges(): void {
    this.carregar();
  }

  carregar(): void {
    this.sinais.carregar();
    this.evolucoes.carregar();
  }

  abrirAnulacao(id: number, sinais: boolean): void {
    this.erro = '';
    this.anulando = { id, sinais };
  }

  anular(motivo: string): void {
    const { id, sinais } = this.anulando!;
    this.salvando = true;
    this.erro = '';
    (sinais ? this.internacaoService.anularSinais(id, motivo) : this.internacaoService.anularEvolucao(id, motivo)).subscribe({
      next: () => {
        this.toast.sucesso('Registro anulado.');
        this.salvando = false;
        this.anulando = null;
        this.carregar();
        this.mudou.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
