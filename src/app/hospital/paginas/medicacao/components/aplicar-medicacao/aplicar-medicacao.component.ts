import { Component, ElementRef, HostListener, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { descricaoVia } from '../../../../constantes/medicacao';
import { LoteDisponivel, ParaAplicar } from '../../../../model/medicacao';
import { MedicacaoService } from '../../medicacao.service';

// Janela que confirma a aplicação e dá baixa no lote usado
@Component({
  selector: 'app-aplicar-medicacao',
  imports: [DatePipe, FormsModule, NgFor, NgIf],
  templateUrl: './aplicar-medicacao.component.html',
})
export class AplicarMedicacaoComponent implements OnInit {
  private medicacaoService = inject(MedicacaoService);
  private injector = inject(Injector);

  medicacao = input.required<ParaAplicar>();
  aplicada = output<void>();
  fechada = output<void>();

  lotes: LoteDisponivel[] = [];
  loteId: number | null = null;
  quantidade: number | null = 1;
  // Frasco já aberto: a baixa foi feita quando ele saiu do estoque
  semBaixa = false;
  temMais = false;
  carregando = true;
  salvando = false;
  erro = '';
  descricaoVia = descricaoVia;

  private pagina = 0;
  private janela = viewChild.required<ElementRef<HTMLElement>>('janela');

  ngOnInit(): void {
    afterNextRender(() => this.janela().nativeElement.focus(), { injector: this.injector });
    this.carregar(0);
  }

  carregarMais(): void {
    this.carregar(this.pagina + 1);
  }

  private carregar(pagina: number): void {
    this.carregando = true;
    this.medicacaoService.lotes(this.medicacao().id, pagina, this.medicacao().sePrecisar).subscribe({
      next: (resposta) => {
        this.lotes = [...this.lotes, ...resposta.content];
        this.pagina = pagina;
        this.temMais = pagina + 1 < resposta.page.totalPages;
        // Sugere o que vence primeiro
        this.loteId ??= this.lotes[0]?.id ?? null;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  saldo(): number {
    return this.lotes.find((l) => l.id === this.loteId)?.quantidade ?? 0;
  }

  passaDoSaldo(): boolean {
    return !this.semBaixa && !!this.loteId && (this.quantidade ?? 0) > this.saldo();
  }

  valido(): boolean {
    return !this.salvando && (this.semBaixa || (!!this.loteId && inteiroPositivo(this.quantidade) && !this.passaDoSaldo()));
  }

  confirmar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    const [lote, quantidade] = this.semBaixa ? [null, 0] : [this.loteId, this.quantidade!];
    this.medicacaoService.aplicar(this.medicacao().id, lote, quantidade, this.medicacao().sePrecisar).subscribe({
      next: () => this.aplicada.emit(),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
