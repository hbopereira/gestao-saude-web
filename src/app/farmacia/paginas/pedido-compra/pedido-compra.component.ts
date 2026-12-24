import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, Subscription, tap } from 'rxjs';

import { STATUS_PEDIDO_COMPRA } from '../../constantes/status-pedido-compra';
import { Fornecedor } from '../../model/fornecedor';
import { Pagina } from '../../../model/pagina';
import { ItemPedido, PedidoCompra } from '../../model/pedido-compra';
import { Produto } from '../../model/produto';
import { Relatorio } from '../../../model/relatorio';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { formatarCnpj, hoje, inteiroPositivo } from '../../../util/validacoes';
import { FornecedorService } from '../fornecedor/fornecedor.service';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { PedidoCompraService } from './pedido-compra.service';

// O pedido não mexe no estoque: quem dá entrada é a nota fiscal lançada a partir dele
@Component({
  selector: 'app-pedido-compra',
  imports: [
    BuscaSelectComponent, CurrencyPipe, DatePipe, DecimalPipe, EstornoComponent, FolhaRelatorioComponent,
    FormsModule, NgFor, NgIf, PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './pedido-compra.component.html',
})
export class PedidoCompraComponent implements OnInit {
  private pedidoCompraService = inject(PedidoCompraService);
  private fornecedorService = inject(FornecedorService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Guarda os produtos vistos, para montar a lista com o nome do escolhido
  private produtosVistos = new Map<number, Produto>();
  buscarProdutos = (texto: string, pagina: number): Observable<Pagina<Produto>> =>
    this.produtoService.listar(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((p) => this.produtosVistos.set(p.id!, p))));
  buscarFornecedores = (texto: string, pagina: number) => this.fornecedorService.listar(pagina, 20, texto, true);
  // No filtro entram também os inativos, que podem ter pedidos antigos
  buscarTodosFornecedores = (texto: string, pagina: number) => this.fornecedorService.listar(pagina, 20, texto);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  nomeProduto = (p: { nome: string; concentracao: string | null }) => [p.nome, p.concentracao].filter(Boolean).join(' ');
  rotuloFornecedor = (f: Fornecedor) => f.razaoSocial;
  rotuloUnidade = (u: UnidadeSaude) => u.nome;

  hoje = hoje();
  novo = this.pedidoVazio();
  itens: ItemPedido[] = [];
  produtoId: number | null = null;
  quantidade: number | null = null;

  pedidos: PedidoCompra[] = [];
  emAberto = true;
  filtroFornecedorId: number | null = null;
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  private consulta?: Subscription;

  carregando = false;
  salvando = false;

  folha: Relatorio | null = null;

  encerrando: PedidoCompra | null = null;
  salvandoEncerramento = false;
  erroEncerramento = '';

  ngOnInit(): void {
    this.itens = this.pedidoCompraService.pegarRascunho();
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.pedidoCompraService
      .listar(this.pagina, this.tamanho, this.filtroFornecedorId, this.emAberto).subscribe({
        next: (resposta) => {
          this.pedidos = resposta.content;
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

  // ----- Novo pedido -----

  jaPedido(): boolean {
    return this.itens.some((i) => i.produto.id === this.produtoId);
  }

  novoItemValido(): boolean {
    return !!this.produtoId && inteiroPositivo(this.quantidade) && !this.jaPedido();
  }

  adicionarItem(): void {
    if (!this.novoItemValido()) {
      return;
    }
    const p = this.produtosVistos.get(this.produtoId!)!;
    this.itens = [...this.itens, {
      produto: { id: p.id!, nome: p.nome, concentracao: p.concentracao }, quantidade: this.quantidade, valorUnitario: null,
    }];
    this.produtoId = null;
    this.quantidade = null;
  }

  removerItem(item: ItemPedido): void {
    this.itens = this.itens.filter((i) => i !== item);
  }

  itemCorreto(item: ItemPedido): boolean {
    return inteiroPositivo(item.quantidade) && (item.valorUnitario === null || item.valorUnitario > 0);
  }

  total(itens: { quantidade: number | null; valorUnitario: number | null }[]): number {
    return itens.reduce((soma, i) => soma + (i.quantidade ?? 0) * (i.valorUnitario ?? 0), 0);
  }

  // Produto escolhido e ainda não adicionado: avisa para o pedido não ir sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.produtoId;
  }

  formValido(): boolean {
    return !!this.novo.fornecedorId && !!this.novo.unidadeSaudeId && this.itens.length > 0 && !this.itemPendente()
      && (!this.novo.previsaoEntrega || this.novo.previsaoEntrega >= this.hoje)
      && this.itens.every((i) => this.itemCorreto(i));
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.pedidoCompraService.registrar({
      fornecedorId: this.novo.fornecedorId!,
      unidadeSaudeId: this.novo.unidadeSaudeId!,
      previsaoEntrega: this.novo.previsaoEntrega || null,
      observacao: this.novo.observacao.trim() || null,
      itens: this.itens.map((i) => ({
        produtoId: i.produto.id, quantidade: i.quantidade!, valorUnitario: i.valorUnitario,
      })),
    }).subscribe({
      next: (pedido) => {
        this.toast.sucesso(`Pedido nº ${pedido.id} registrado para ${pedido.fornecedor.razaoSocial}.`);
        this.salvando = false;
        this.novo = this.pedidoVazio();
        this.itens = [];
        this.irParaPagina(0);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  // ----- Acompanhamento -----

  esperando(pedido: PedidoCompra): boolean {
    return pedido.status === 'PENDENTE' || pedido.status === 'PARCIAL';
  }

  atrasado(pedido: PedidoCompra): boolean {
    return this.esperando(pedido) && !!pedido.previsaoEntrega && pedido.previsaoEntrega < this.hoje;
  }

  status(valor: string) {
    return STATUS_PEDIDO_COMPRA.find((s) => s.valor === valor);
  }

  imprimirPedido(pedido: PedidoCompra): void {
    const valorTotal = (i: { quantidade: number; valorUnitario: number | null }) =>
      i.valorUnitario === null ? null : i.quantidade * i.valorUnitario;
    const data = (iso: string) => iso.substring(0, 10).split('-').reverse().join('/');
    this.folha = {
      titulo: `Pedido de compra nº ${pedido.id}`,
      filtros: [
        `Fornecedor: ${pedido.fornecedor.razaoSocial} - CNPJ ${formatarCnpj(pedido.fornecedor.cnpj)}`,
        `Entregar em: ${pedido.unidadeSaude.nome}${pedido.unidadeSaude.endereco ? ' - ' + pedido.unidadeSaude.endereco : ''}`,
        `Pedido em ${data(pedido.dataPedido)} por ${pedido.usuario.nome}`,
        ...(pedido.previsaoEntrega ? [`Entrega prevista: ${data(pedido.previsaoEntrega)}`] : []),
        ...(pedido.observacao ? [`Observação: ${pedido.observacao}`] : []),
      ],
      colunas: [
        { titulo: 'Produto', tipo: 'TEXTO' }, { titulo: 'Quantidade', tipo: 'NUMERO' },
        { titulo: 'Valor unitário', tipo: 'VALOR' }, { titulo: 'Valor total', tipo: 'VALOR' },
      ],
      linhas: pedido.itens.map((i) => [this.nomeProduto(i.produto), i.quantidade, i.valorUnitario, valorTotal(i)]),
      totais: this.total(pedido.itens) ? ['Total dos itens com valor', null, null, this.total(pedido.itens)] : null,
    };
    window.scrollTo({ top: 0 });
  }

  imprimir(): void {
    window.print();
  }

  abrirEncerramento(pedido: PedidoCompra): void {
    this.toast.limpar();
    this.erroEncerramento = '';
    this.encerrando = pedido;
  }

  confirmarEncerramento(motivo: string): void {
    this.salvandoEncerramento = true;
    this.erroEncerramento = '';
    this.pedidoCompraService.encerrar(this.encerrando!.id, motivo).subscribe({
      next: (pedido) => {
        this.toast.sucesso(`Pedido nº ${pedido.id} ${pedido.status === 'CANCELADO' ? 'cancelado' : 'encerrado'}.`);
        this.salvandoEncerramento = false;
        this.encerrando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroEncerramento = this.textoErro(e);
        this.salvandoEncerramento = false;
      },
    });
  }

  private pedidoVazio() {
    return {
      fornecedorId: null as number | null, unidadeSaudeId: null as number | null, previsaoEntrega: '', observacao: '',
    };
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
