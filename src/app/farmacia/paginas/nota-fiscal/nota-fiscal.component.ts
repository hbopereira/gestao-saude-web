import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, tap } from 'rxjs';

import { EntradaEstoque } from '../../model/entrada-estoque';
import { Fornecedor } from '../../model/fornecedor';
import { NotaFiscal } from '../../model/nota-fiscal';
import { Pagina } from '../../../model/pagina';
import { PedidoCompra, PedidoCompraItem } from '../../model/pedido-compra';
import { Produto } from '../../model/produto';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { cnpjValido, hoje, inteiroPositivo, limparCnpj, preenchido } from '../../../util/validacoes';
import { FornecedorService } from '../fornecedor/fornecedor.service';
import { PedidoCompraService } from '../pedido-compra/pedido-compra.service';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { NotaFiscalService } from './nota-fiscal.service';

interface ItemNota {
  produto: Produto;
  numeroLote: string;
  validade: string;
  quantidade: number;
  valorUnitario: number;
  cnpjFabricante: string | null;
}

@Component({
  selector: 'app-nota-fiscal',
  imports: [
    BuscaSelectComponent, CurrencyPipe, DatePipe, EstornoComponent, FormsModule, MascaraDirective, NgFor, NgIf,
    PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './nota-fiscal.component.html',
})
export class NotaFiscalComponent implements OnInit {
  private notaService = inject(NotaFiscalService);
  private fornecedorService = inject(FornecedorService);
  private pedidoCompraService = inject(PedidoCompraService);
  private rota = inject(ActivatedRoute);
  private router = inject(Router);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Guarda os produtos vistos, para montar a lista com o nome do escolhido
  private produtosVistos = new Map<number, Produto>();
  buscarProdutos = (texto: string, pagina: number): Observable<Pagina<Produto>> =>
    this.produtoService.listar(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((p) => this.produtosVistos.set(p.id!, p))));
  buscarFornecedores = (texto: string, pagina: number) => this.fornecedorService.listar(pagina, 20, texto, true);
  // No filtro entram também os inativos, que podem ter notas antigas
  buscarTodosFornecedores = (texto: string, pagina: number) => this.fornecedorService.listar(pagina, 20, texto);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  nomeProduto = (p: Produto | { id: number }) =>
    [(p as Produto).nome, (p as Produto).concentracao].filter(Boolean).join(' ');
  rotuloFornecedor = (f: Fornecedor) => f.razaoSocial;
  rotuloUnidade = (u: UnidadeSaude) => u.nome;

  hoje = hoje();
  nota = this.notaVazia();
  item = this.itemVazio();
  itens: ItemNota[] = [];

  // Pedido de compra que esta nota atende; define o fornecedor e a unidade
  pedido: PedidoCompra | null = null;
  produtoDoPedido: Produto | null = null;

  notas: NotaFiscal[] = [];
  filtroFornecedorId: number | null = null;
  filtroNumero = '';
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  private consulta?: Subscription;
  private esperaBusca?: ReturnType<typeof setTimeout>;

  // Nota com os itens abertos na tabela
  abertaId: number | null = null;
  itensAbertos: EntradaEstoque[] = [];
  paginaItens = 0;
  totalPaginasItens = 0;
  totalItens = 0;
  carregandoItens = false;
  private consultaItens?: Subscription;

  carregando = false;
  salvando = false;

  estornando: NotaFiscal | null = null;
  salvandoEstorno = false;
  erroEstorno = '';

  ngOnInit(): void {
    const pedidoId = Number(this.rota.snapshot.queryParamMap.get('pedido'));
    if (pedidoId) {
      this.carregarPedido(pedidoId);
    }
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.fecharItens();
    this.carregando = true;
    this.consulta = this.notaService.listar(this.pagina, this.tamanho, this.filtroFornecedorId, this.filtroNumero)
      .subscribe({
        next: (resposta) => {
          this.notas = resposta.content;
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

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  // Espera o usuário parar de digitar
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.irParaPagina(0), 300);
  }

  alternarItens(nota: NotaFiscal): void {
    const abrir = this.abertaId !== nota.id;
    this.fecharItens();
    if (!abrir) {
      return;
    }
    this.abertaId = nota.id;
    this.irParaPaginaItens(0);
  }

  irParaPaginaItens(pagina: number): void {
    this.consultaItens?.unsubscribe();
    this.carregandoItens = true;
    this.consultaItens = this.notaService.itens(this.abertaId!, pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.itensAbertos = resposta.content;
        this.paginaItens = resposta.page.number;
        this.totalPaginasItens = resposta.page.totalPages;
        this.totalItens = resposta.page.totalElements;
        this.carregandoItens = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.fecharItens();
      },
    });
  }

  // ----- Pedido de compra -----

  private carregarPedido(id: number): void {
    this.pedidoCompraService.buscar(id).subscribe({
      next: (pedido) => {
        this.pedido = pedido;
        this.nota.fornecedorId = pedido.fornecedor.id!;
        this.nota.unidadeSaudeId = pedido.unidadeSaude.id!;
      },
      error: (e: HttpErrorResponse) => this.toast.erro(this.textoErro(e)),
    });
  }

  // Desconta o que já chegou e o que já está nesta nota
  falta(item: PedidoCompraItem): number {
    const nesta = this.itens.filter((i) => i.produto.id === item.produto.id).reduce((s, i) => s + i.quantidade, 0);
    return Math.max(0, item.quantidade - item.quantidadeRecebida - nesta);
  }

  preencher(item: PedidoCompraItem): void {
    this.produtosVistos.set(item.produto.id!, item.produto);
    this.produtoDoPedido = item.produto;
    this.item = {
      ...this.itemVazio(), produtoId: item.produto.id!, quantidade: this.falta(item), valorUnitario: item.valorUnitario,
    };
    document.getElementById('lote')?.focus();
  }

  soltarPedido(): void {
    this.pedido = null;
    this.nota.fornecedorId = null;
    this.nota.unidadeSaudeId = null;
    // Tira o pedido do endereço, para não voltar ao recarregar a página
    this.router.navigate([], { relativeTo: this.rota, queryParams: {} });
  }

  // ----- Itens da nova nota -----

  cnpjComErro(): boolean {
    return preenchido(this.item.cnpjFabricante) && !cnpjValido(this.item.cnpjFabricante);
  }

  itemValido(): boolean {
    const i = this.item;
    return !!i.produtoId && preenchido(i.numeroLote) && i.validade >= this.hoje && inteiroPositivo(i.quantidade)
      && (i.valorUnitario ?? 0) > 0 && !this.cnpjComErro();
  }

  adicionarItem(): void {
    if (!this.itemValido()) {
      return;
    }
    const i = this.item;
    this.itens = [...this.itens, {
      produto: this.produtosVistos.get(i.produtoId!)!,
      numeroLote: i.numeroLote.trim().toUpperCase(),
      validade: i.validade,
      quantidade: i.quantidade!,
      valorUnitario: i.valorUnitario!,
      cnpjFabricante: limparCnpj(i.cnpjFabricante) || null,
    }];
    this.item = this.itemVazio();
  }

  removerItem(item: ItemNota): void {
    this.itens = this.itens.filter((i) => i !== item);
  }

  somaItens(): number {
    return this.itens.reduce((soma, i) => soma + i.quantidade * i.valorUnitario, 0);
  }

  // Positiva quando a nota vale mais que os itens; ignora diferença menor que um centavo
  diferenca(): number {
    const valor = Math.round(((this.nota.valorTotal ?? 0) - this.somaItens()) * 100) / 100;
    return this.itens.length > 0 && this.nota.valorTotal ? valor : 0;
  }

  // Produto escolhido e ainda não adicionado: avisa para a nota não ir sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.item.produtoId;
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
        this.irParaPagina(0);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  // ----- Estorno -----

  abrirEstorno(nota: NotaFiscal): void {
    this.toast.limpar();
    this.erroEstorno = '';
    this.estornando = nota;
  }

  confirmarEstorno(motivo: string): void {
    this.salvandoEstorno = true;
    this.erroEstorno = '';
    this.notaService.estornar(this.estornando!.id, motivo).subscribe({
      next: (estornada) => {
        this.toast.sucesso(`Nota ${estornada.numero} estornada. Os itens saíram do estoque.`);
        this.salvandoEstorno = false;
        this.estornando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroEstorno = this.textoErro(e);
        this.salvandoEstorno = false;
      },
    });
  }

  private fecharItens(): void {
    this.consultaItens?.unsubscribe();
    this.abertaId = null;
    this.itensAbertos = [];
    this.totalPaginasItens = 0;
    this.totalItens = 0;
    this.carregandoItens = false;
  }

  private notaVazia() {
    return {
      fornecedorId: null as number | null, unidadeSaudeId: null as number | null, numero: '', serie: '',
      dataEmissao: '', valorTotal: null as number | null, observacao: '',
    };
  }

  private itemVazio() {
    return {
      produtoId: null as number | null, numeroLote: '', validade: '', quantidade: null as number | null,
      valorUnitario: null as number | null, cnpjFabricante: '',
    };
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
