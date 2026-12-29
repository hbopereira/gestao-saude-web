import { Component, OnInit, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { descricaoVia } from '../../../../constantes/medicacao';
import { LocalMedicacao, LoteDisponivel, ParaAplicar } from '../../../../model/medicacao';
import { MedicacaoService } from '../../medicacao.service';

// Janela que confirma a aplicação e dá baixa no lote usado
@Component({
  selector: 'app-aplicar-medicacao',
  imports: [DatePipe, FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './aplicar-medicacao.component.html',
})
export class AplicarMedicacaoComponent implements OnInit {
  private medicacaoService = inject(MedicacaoService);

  medicacao = input.required<ParaAplicar>();
  aplicada = output<void>();
  fechada = output<void>();

  locais: LocalMedicacao[] = [];
  localId: number | null = null;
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
  private consulta?: Subscription;

  ngOnInit(): void {
    this.medicacaoService.locais(this.medicacao().id, this.medicacao().sePrecisar).subscribe({
      next: (locais) => {
        this.locais = locais;
        this.trocarLocal(locais.find((l) => l.padrao)?.id ?? null);
      },
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  // A farmácia principal só abastece: aparece no aviso de falta, não na escolha
  paraAplicar(): LocalMedicacao[] {
    return this.locais.filter((l) => l.aplica);
  }

  trocarLocal(id: number | null): void {
    this.consulta?.unsubscribe();
    this.localId = id;
    this.lotes = [];
    this.loteId = null;
    this.temMais = false;
    this.erro = '';
    this.carregando = false;
    if (id) {
      this.carregar(0);
    }
  }

  semSaldo(): string {
    const outros = this.locais.filter((l) => l.id !== this.localId && l.saldo > 0)
      .map((l) => `${l.nome}: ${l.saldo}${l.aplica ? '' : ' (peça à farmácia)'}`);
    return outros.length ? `Sem saldo aqui. Tem em ${outros.join('; ')}.`
      : 'O hospital está sem estoque deste medicamento. Peça à farmácia ou avise o médico.';
  }

  carregarMais(): void {
    this.carregar(this.pagina + 1);
  }

  private carregar(pagina: number): void {
    this.carregando = true;
    this.consulta = this.medicacaoService.lotes(this.medicacao().id, this.localId!, pagina, this.medicacao().sePrecisar).subscribe({
      next: (resposta) => {
        this.lotes = [...this.lotes, ...resposta.content];
        this.pagina = pagina;
        this.temMais = pagina + 1 < resposta.page.totalPages;
        // Sugere o que vence primeiro
        this.loteId ??= this.lotes[0]?.id ?? null;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  private falhou(e: HttpErrorResponse): void {
    this.erro = textoErro(e);
    this.carregando = false;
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

  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
