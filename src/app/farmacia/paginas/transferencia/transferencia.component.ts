import { Component, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { STATUS_TRANSFERENCIA } from '../../constantes/status-transferencia';
import { ItemLote } from '../../model/item-lote';
import { Lote } from '../../model/lote';
import { Produto } from '../../model/produto';
import { Transferencia } from '../../model/transferencia';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ItensLoteComponent } from '../../templates/itens-lote/itens-lote.component';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { TransferenciaService } from './transferencia.service';

// O saldo sai da origem no envio e entra no destino só quando o recebimento é confirmado
@Component({
  selector: 'app-transferencia',
  imports: [
    BuscaSelectComponent, DatePipe, EstornoComponent, FormsModule, ItensLoteComponent, NgFor, NgIf,
    PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './transferencia.component.html',
})
export class TransferenciaComponent implements OnInit {
  private transferenciaService = inject(TransferenciaService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  private itensLote = viewChild(ItensLoteComponent);

  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  rotuloUnidade = (u: UnidadeSaude) => u.nome;
  listaStatus = STATUS_TRANSFERENCIA;

  origemId: number | null = null;
  destinoId: number | null = null;
  observacao = '';
  itens: ItemLote[] = [];

  transferencias: Transferencia[] = [];
  filtroStatus = '';
  filtroUnidadeId: number | null = null;
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  private consulta?: Subscription;

  carregando = false;
  salvando = false;

  // Transferência com o recebimento a confirmar na própria linha
  recebendoId: number | null = null;

  cancelando: Transferencia | null = null;
  salvandoCancelamento = false;
  erroCancelamento = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.transferenciaService
      .listar(this.pagina, this.tamanho, this.filtroStatus, this.filtroUnidadeId)
      .subscribe({
        next: (resposta) => {
          this.transferencias = resposta.content;
          this.totalPaginas = resposta.page.totalPages;
          this.totalRegistros = resposta.page.totalElements;
          this.carregando = false;
        },
        error: (e: HttpErrorResponse) => {
          this.toast.erro(this.textoErro(e));
          this.carregando = false;
        },
      });
  }

  filtrar(): void {
    this.irParaPagina(0);
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.recebendoId = null;
    this.carregar();
  }

  mesmaUnidade(): boolean {
    return !!this.origemId && this.origemId === this.destinoId;
  }

  // Produto escolhido e ainda não adicionado: avisa para não enviar sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.itensLote()?.pendente;
  }

  formValido(): boolean {
    return !!this.origemId && !!this.destinoId && !this.mesmaUnidade() && this.itens.length > 0 && !this.itemPendente();
  }

  enviar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.transferenciaService.enviar({
      origemId: this.origemId!,
      destinoId: this.destinoId!,
      observacao: this.observacao.trim() || null,
      itens: this.itens.map((i) => ({ loteId: i.lote.id!, quantidade: i.quantidade })),
    }).subscribe({
      next: (enviada) => {
        this.toast.sucesso(`Transferência enviada. O saldo entra em ${enviada.destino.nome} quando o recebimento for confirmado.`);
        this.salvando = false;
        this.itens = [];
        this.destinoId = null;
        this.observacao = '';
        this.irParaPagina(0);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  confirmarRecebimento(transferencia: Transferencia): void {
    if (this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.transferenciaService.receber(transferencia.id).subscribe({
      next: () => {
        this.toast.sucesso(`Recebimento confirmado. O saldo entrou em ${transferencia.destino.nome}.`);
        this.salvando = false;
        this.recebendoId = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
        this.recebendoId = null;
        this.carregar();
      },
    });
  }

  abrirCancelamento(transferencia: Transferencia): void {
    this.toast.limpar();
    this.erroCancelamento = '';
    this.cancelando = transferencia;
  }

  confirmarCancelamento(motivo: string): void {
    this.salvandoCancelamento = true;
    this.erroCancelamento = '';
    this.transferenciaService.cancelar(this.cancelando!.id, motivo).subscribe({
      next: (cancelada) => {
        this.toast.sucesso(`Transferência cancelada. O saldo voltou para ${cancelada.origem.nome}.`);
        this.salvandoCancelamento = false;
        this.cancelando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroCancelamento = this.textoErro(e);
        this.salvandoCancelamento = false;
      },
    });
  }

  status(valor: string) {
    return STATUS_TRANSFERENCIA.find((s) => s.valor === valor);
  }

  descricaoItem(item: { lote: Lote; quantidade: number }): string {
    const p = item.lote.produto as Produto;
    return `${item.quantidade} de ${[p.nome, p.concentracao].filter(Boolean).join(' ')}, lote ${item.lote.numero}`;
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
