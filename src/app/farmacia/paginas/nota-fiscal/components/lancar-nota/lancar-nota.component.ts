import { Component, OnInit, inject, output, viewChild } from '@angular/core';
import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { MascaraDirective } from '../../../../../templates/mascara/mascara.directive';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje, preenchido } from '../../../../../util/validacoes';
import { FornecedorResumo } from '../../../../model/fornecedor';
import { PedidoCompra, PedidoCompraItem } from '../../../../model/pedido-compra';
import { UnidadeSaudeResumo } from '../../../../model/unidade-saude';
import { nomeProduto } from '../../../../util/produto';
import { FornecedorService } from '../../../fornecedor/fornecedor.service';
import { PedidoCompraService } from '../../../pedido-compra/pedido-compra.service';
import { UnidadeSaudeService } from '../../../unidade-saude/unidade-saude.service';
import { NotaFiscalService } from '../../nota-fiscal.service';
import { ItemNota, somaItens } from '../../util/itens-nota';
import { ItensNotaComponent } from '../itens-nota/itens-nota.component';

// Formulário da nota nova, que pode atender um pedido de compra (?pedido= no endereço)
@Component({
  selector: 'app-lancar-nota',
  imports: [BuscaSelectComponent, CurrencyPipe, FormsModule, ItensNotaComponent, MascaraDirective, NgFor, NgIf],
  templateUrl: './lancar-nota.component.html',
})
export class LancarNotaComponent implements OnInit {
  private notaService = inject(NotaFiscalService);
  private fornecedorService = inject(FornecedorService);
  private pedidoCompraService = inject(PedidoCompraService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private rota = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  private itensNota = viewChild(ItensNotaComponent);

  lancada = output<void>();

  buscarFornecedores = (texto: string, pagina: number) => this.fornecedorService.listarResumos(pagina, 20, texto, true);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  rotuloFornecedor = (f: FornecedorResumo) => f.razaoSocial;
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;
  nomeProduto = nomeProduto;

  hoje = hoje();
  nota = this.notaVazia();
  itens: ItemNota[] = [];
  // Pedido de compra que esta nota atende; define o fornecedor e a unidade
  pedido: PedidoCompra | null = null;
  salvando = false;

  constructor() {
    avisarAoSair(() => this.mudou());
  }

  ngOnInit(): void {
    const pedidoId = Number(this.rota.snapshot.queryParamMap.get('pedido'));
    if (pedidoId) {
      this.carregarPedido(pedidoId);
    }
  }

  // ----- Pedido de compra -----

  private carregarPedido(id: number): void {
    this.pedidoCompraService.buscar(id).subscribe({
      next: (pedido) => {
        this.pedido = pedido;
        this.nota.fornecedorId = pedido.fornecedor.id!;
        this.nota.unidadeSaudeId = pedido.unidadeSaude.id;
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  // Desconta o que já chegou e o que já está nesta nota
  falta(item: PedidoCompraItem): number {
    const nesta = this.itens.filter((i) => i.produto.id === item.produto.id).reduce((s, i) => s + i.quantidade, 0);
    return Math.max(0, item.quantidade - item.quantidadeRecebida - nesta);
  }

  preencher(item: PedidoCompraItem): void {
    this.itensNota()?.preencher(item, this.falta(item));
  }

  soltarPedido(): void {
    this.pedido = null;
    this.nota.fornecedorId = null;
    this.nota.unidadeSaudeId = null;
    // Tira o pedido do endereço, para não voltar ao recarregar a página
    this.router.navigate([], { relativeTo: this.rota, queryParams: {} });
  }

  // ----- Conferência e envio -----

  // O fornecedor e a unidade não contam: podem vir do pedido ou da nota anterior
  private mudou(): boolean {
    const n = this.nota;
    return this.itens.length > 0 || !!this.itensNota()?.pendente || !!n.dataEmissao || !!n.valorTotal
      || [n.numero, n.serie, n.observacao].some((texto) => preenchido(texto));
  }

  // Positiva quando a nota vale mais que os itens; ignora diferença menor que um centavo
  diferenca(): number {
    const valor = Math.round(((this.nota.valorTotal ?? 0) - somaItens(this.itens)) * 100) / 100;
    return this.itens.length > 0 && this.nota.valorTotal ? valor : 0;
  }

  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.itensNota()?.pendente;
  }

  formValido(): boolean {
    const n = this.nota;
    return !!n.fornecedorId && !!n.unidadeSaudeId && /^\d{1,9}$/.test(n.numero.trim())
      && /^\d{0,3}$/.test(n.serie.trim()) && !!n.dataEmissao && n.dataEmissao <= this.hoje
      && (n.valorTotal ?? 0) > 0 && this.itens.length > 0 && !this.itemPendente();
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    const n = this.nota;
    this.notaService.registrar({
      fornecedorId: n.fornecedorId!,
      unidadeSaudeId: n.unidadeSaudeId!,
      pedidoCompraId: this.pedido?.id ?? null,
      numero: n.numero.trim(),
      serie: n.serie.trim(),
      dataEmissao: n.dataEmissao,
      valorTotal: n.valorTotal!,
      observacao: n.observacao.trim() || null,
      itens: this.itens.map(({ produto, ...resto }) => ({ produtoId: produto.id!, ...resto })),
    }).subscribe({
      next: (salva) => {
        this.toast.sucesso(`Nota ${salva.numero} lançada. Os itens entraram no estoque de ${salva.unidadeSaude.nome}.`);
        this.salvando = false;
        // Mantém a unidade, que costuma ser sempre a mesma
        this.nota = { ...this.notaVazia(), unidadeSaudeId: this.pedido ? null : n.unidadeSaudeId };
        if (this.pedido) {
          this.soltarPedido();
        }
        this.itens = [];
        this.lancada.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  private notaVazia() {
    return {
      fornecedorId: null as number | null, unidadeSaudeId: null as number | null, numero: '', serie: '',
      dataEmissao: '', valorTotal: null as number | null, observacao: '',
    };
  }
}
