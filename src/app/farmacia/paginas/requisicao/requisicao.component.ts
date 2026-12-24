import { Component, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, Subscription, tap } from 'rxjs';

import { STATUS_REQUISICAO } from '../../constantes/status-requisicao';
import { STATUS_TRANSFERENCIA } from '../../constantes/status-transferencia';
import { ItemLote } from '../../model/item-lote';
import { Pagina } from '../../../model/pagina';
import { Produto } from '../../model/produto';
import { Requisicao } from '../../model/requisicao';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ItensLoteComponent } from '../../templates/itens-lote/itens-lote.component';
import { inteiroPositivo } from '../../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { RequisicaoService } from './requisicao.service';

// Uma unidade pede e a outra atende. O pedido não mexe no estoque: atender gera a transferência
@Component({
  selector: 'app-requisicao',
  imports: [
    BuscaSelectComponent, DatePipe, EstornoComponent, FormsModule, ItensLoteComponent, NgFor, NgIf,
    PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './requisicao.component.html',
})
export class RequisicaoComponent implements OnInit {
  private requisicaoService = inject(RequisicaoService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  private itensLote = viewChild(ItensLoteComponent);

  // Guarda os produtos vistos, para montar a lista com o nome do escolhido
  private produtosVistos = new Map<number, Produto>();
  buscarProdutos = (texto: string, pagina: number): Observable<Pagina<Produto>> =>
    this.produtoService.listar(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((p) => this.produtosVistos.set(p.id!, p))));
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  nomeProduto = (p: Produto) => [p.nome, p.concentracao].filter(Boolean).join(' ');
  rotuloUnidade = (u: UnidadeSaude) => u.nome;
  listaStatus = STATUS_REQUISICAO;

  // Novo pedido
  solicitanteId: number | null = null;
  fornecedoraId: number | null = null;
  observacao = '';
  itens: { produto: Produto; quantidade: number }[] = [];
  produtoId: number | null = null;
  quantidade: number | null = null;

  // Pedido aberto para atender, com os lotes que vão sair
  atendendo: Requisicao | null = null;
  lotes: ItemLote[] = [];
  observacaoEnvio = '';
  carregandoSugestao = false;
  private sugestao?: Subscription;

  requisicoes: Requisicao[] = [];
  filtroStatus = 'PENDENTE';
  filtroUnidadeId: number | null = null;
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  private consulta?: Subscription;

  carregando = false;
  salvando = false;

  cancelando: Requisicao | null = null;
  salvandoCancelamento = false;
  erroCancelamento = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.requisicaoService
      .listar(this.pagina, this.tamanho, this.filtroStatus, this.filtroUnidadeId)
      .subscribe({
        next: (resposta) => {
          this.requisicoes = resposta.content;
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

  mesmaUnidade(): boolean {
    return !!this.solicitanteId && this.solicitanteId === this.fornecedoraId;
  }

  jaPedido(): boolean {
    return this.itens.some((i) => i.produto.id === this.produtoId);
  }

  itemValido(): boolean {
    return !!this.produtoId && inteiroPositivo(this.quantidade) && !this.jaPedido();
  }

  adicionarItem(): void {
    if (!this.itemValido()) {
      return;
    }
    this.itens = [...this.itens, { produto: this.produtosVistos.get(this.produtoId!)!, quantidade: this.quantidade! }];
    this.produtoId = null;
    this.quantidade = null;
  }

  // Produto escolhido e ainda não adicionado: avisa para o pedido não ir sem ele
  itemPendente(): boolean {
    return this.itens.length > 0 && !!this.produtoId;
  }

  formValido(): boolean {
    return !!this.solicitanteId && !!this.fornecedoraId && !this.mesmaUnidade() && this.itens.length > 0
      && !this.itemPendente();
  }

  solicitar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.requisicaoService.solicitar({
      solicitanteId: this.solicitanteId!,
      fornecedoraId: this.fornecedoraId!,
      observacao: this.observacao.trim() || null,
      itens: this.itens.map((i) => ({ produtoId: i.produto.id!, quantidade: i.quantidade })),
    }).subscribe({
      next: (r) => {
        this.toast.sucesso(`Requisição nº ${r.id} enviada para ${r.fornecedora.nome}.`);
        this.salvando = false;
        this.itens = [];
        this.observacao = '';
        this.irParaPagina(0);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  // ----- Atendimento -----

  abrirAtendimento(requisicao: Requisicao): void {
    this.fecharAtendimento();
    this.toast.limpar();
    this.atendendo = requisicao;
    this.carregandoSugestao = true;
    this.sugestao = this.requisicaoService.sugerir(requisicao.id).subscribe({
      next: (sugestao) => {
        this.lotes = sugestao.map((s) => ({ ...s, diasTratamento: null }));
        this.carregandoSugestao = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.carregandoSugestao = false;
      },
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  fecharAtendimento(): void {
    this.sugestao?.unsubscribe();
    this.carregandoSugestao = false;
    this.atendendo = null;
    this.lotes = [];
    this.observacaoEnvio = '';
  }

  enviando(produtoId: number): number {
    return this.lotes.filter((l) => (l.lote.produto as Produto).id === produtoId)
      .reduce((soma, l) => soma + l.quantidade, 0);
  }

  // O que impede o envio; vazio quando está tudo certo
  problemaAtendimento(): string {
    if (this.itensLote()?.pendente) {
      return 'Há um produto escolhido que ainda não foi adicionado. Clique em Adicionar item ou limpe o campo.';
    }
    const itens = this.atendendo?.itens ?? [];
    const demais = itens.find((i) => this.enviando(i.produto.id!) > i.quantidade);
    if (demais) {
      return `Foram pedidos ${demais.quantidade} de ${this.nomeProduto(demais.produto)}. Remova o lote e adicione com a quantidade certa.`;
    }
    const fora = this.lotes.find((l) => !itens.some((i) => i.produto.id === (l.lote.produto as Produto).id));
    return fora ? `${this.nomeProduto(fora.lote.produto as Produto)} não foi pedido nesta requisição.` : '';
  }

  // Envio menor que o pedido é permitido, mas a tela avisa
  parcial(): boolean {
    return this.lotes.length > 0 && !!this.atendendo?.itens.some((i) => this.enviando(i.produto.id!) < i.quantidade);
  }

  atender(): void {
    if (this.salvando || this.lotes.length === 0 || this.problemaAtendimento()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.requisicaoService.atender(this.atendendo!.id, this.observacaoEnvio.trim() || null,
      this.lotes.map((l) => ({ loteId: l.lote.id!, quantidade: l.quantidade }))).subscribe({
      next: (r) => {
        this.toast.sucesso(`Requisição nº ${r.id} atendida. O saldo entra em ${r.solicitante.nome} quando o recebimento for confirmado em Transferências.`);
        this.salvando = false;
        this.fecharAtendimento();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
        this.carregar();
      },
    });
  }

  // ----- Cancelamento -----

  abrirCancelamento(requisicao: Requisicao): void {
    this.toast.limpar();
    this.erroCancelamento = '';
    this.cancelando = requisicao;
  }

  confirmarCancelamento(motivo: string): void {
    const requisicao = this.cancelando!;
    this.salvandoCancelamento = true;
    this.erroCancelamento = '';
    this.requisicaoService.cancelar(requisicao.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`Requisição nº ${requisicao.id} cancelada.`);
        this.salvandoCancelamento = false;
        this.cancelando = null;
        if (this.atendendo?.id === requisicao.id) {
          this.fecharAtendimento();
        }
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroCancelamento = this.textoErro(e);
        this.salvandoCancelamento = false;
      },
    });
  }

  status(valor: string) {
    return STATUS_REQUISICAO.find((s) => s.valor === valor);
  }

  statusTransferencia(valor: string): string {
    return STATUS_TRANSFERENCIA.find((s) => s.valor === valor)?.descricao.toLowerCase() ?? valor;
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
