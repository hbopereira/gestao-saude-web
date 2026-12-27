import { Component, OnInit, inject, input } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../../../seguranca/auth.service';
import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { somarDias } from '../../../../../util/validacoes';
import { tipoLiquido } from '../../../../constantes/liquido';
import { BalancoDia, Liquido, TipoLiquido } from '../../../../model/liquido';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { InternacaoService } from '../../internacao.service';
import { RegistrarLiquidoComponent } from '../registrar-liquido/registrar-liquido.component';

// Controle de líquidos: o saldo e os registros de um dia do hospital
@Component({
  selector: 'app-liquidos',
  imports: [DatePipe, DecimalPipe, EstornoComponent, NgFor, NgIf, PaginacaoComponent, RegistrarLiquidoComponent],
  templateUrl: './liquidos.component.html',
})
export class LiquidosComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);

  internacaoId = input.required<number>();
  // Leito e nome
  paciente = input.required<string>();
  aberta = input(true);

  usuarioId = inject(AuthService).usuario?.id;
  tipo = (valor: TipoLiquido) => tipoLiquido(valor);
  porId = (_: number, item: { id: number }) => item.id;

  balanco: BalancoDia | null = null;
  // O dia do hospital agora: quem diz é a API, pelo horário do plantão
  hoje = '';
  lista = new ListaPaginada<Liquido>((p, t) => this.internacaoService.liquidos(this.internacaoId(), this.balanco!.dia, p, t), 5);

  registrando = false;
  anulando: Liquido | null = null;
  salvando = false;
  erro = '';
  erroBalanco = '';

  ngOnInit(): void {
    this.carregar();
  }

  // Sem dia, mostra o de agora
  carregar(dia?: string): void {
    this.internacaoService.balanco(this.internacaoId(), dia).subscribe({
      next: (balanco) => {
        this.erroBalanco = '';
        this.balanco = balanco;
        this.hoje = dia ? this.hoje : balanco.dia;
        this.lista.ir(0);
      },
      error: (e: HttpErrorResponse) => (this.erroBalanco = textoErro(e)),
    });
  }

  mudarDia(dias: number): void {
    this.carregar(somarDias(this.balanco!.dia, dias));
  }

  registrado(): void {
    this.registrando = false;
    this.toast.sucesso('Líquido registrado.');
    this.carregar(this.balanco?.dia);
  }

  abrirAnulacao(liquido: Liquido): void {
    this.erro = '';
    this.anulando = liquido;
  }

  anular(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.internacaoService.anularLiquido(this.anulando!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso('Registro anulado.');
        this.salvando = false;
        this.anulando = null;
        this.carregar(this.balanco!.dia);
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
