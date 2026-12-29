import { Component, OnInit, inject, input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { textoErro } from '../../../../../util/erros';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { AlvoMedicacao, LocalMedicacao, LoteDisponivel, SaidaLote } from '../../../../model/medicacao';
import { MedicacaoService } from '../../medicacao.service';

// De onde sai o medicamento usado: farmácia, lote e quantidade. Quem usa lê a escolha em saida()
@Component({
  selector: 'app-escolher-lote',
  imports: [DatePipe, FormsModule, NgFor, NgIf],
  templateUrl: './escolher-lote.component.html',
})
export class EscolherLoteComponent implements OnInit {
  private medicacaoService = inject(MedicacaoService);

  alvo = input.required<AlvoMedicacao>();

  locais: LocalMedicacao[] = [];
  localId: number | null = null;
  lotes: LoteDisponivel[] = [];
  loteId: number | null = null;
  quantidade: number | null = 1;
  // Frasco já aberto: a baixa foi feita quando ele saiu do estoque
  semBaixa = false;
  temMais = false;
  carregando = true;
  erro = '';

  private pagina = 0;
  private consulta?: Subscription;

  ngOnInit(): void {
    this.medicacaoService.locais(this.alvo()).subscribe({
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
    this.consulta = this.medicacaoService.lotes(this.alvo(), this.localId!, pagina).subscribe({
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
    return this.semBaixa || (!!this.loteId && inteiroPositivo(this.quantidade) && !this.passaDoSaldo());
  }

  saida(): SaidaLote {
    return this.semBaixa ? { loteId: null, quantidade: 0 } : { loteId: this.loteId, quantidade: this.quantidade! };
  }

  numeroDoLote(): string {
    return this.semBaixa ? '' : this.lotes.find((l) => l.id === this.loteId)?.numero ?? '';
  }
}
