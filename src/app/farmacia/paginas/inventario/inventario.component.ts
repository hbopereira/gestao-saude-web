import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { Inventario, InventarioItem, ResumoInventario } from '../../model/inventario';
import { Produto } from '../../model/produto';
import { Relatorio } from '../../../model/relatorio';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { inteiroPositivo, preenchido } from '../../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { InventarioService } from './inventario.service';

@Component({
  selector: 'app-inventario',
  imports: [
    BuscaSelectComponent, DatePipe, DecimalPipe, EstornoComponent, FolhaRelatorioComponent, FormsModule, NgClass,
    NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './inventario.component.html',
})
export class InventarioComponent implements OnInit {
  private inventarioService = inject(InventarioService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Inclui inativos, que ainda podem ter estoque para contar
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto);
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto);
  rotuloUnidade = (u: UnidadeSaude) => u.nome;
  nomeProduto = (p: Produto) => [p.nome, p.concentracao].filter(Boolean).join(' ');

  tamanho = 20;
  carregando = false;
  salvando = false;

  // Lista de inventários
  inventarios: Inventario[] = [];
  unidadeSaudeId: number | null = null;
  pagina = 0;
  totalPaginas = 0;
  totalRegistros = 0;

  // Inventário escolhido, com a contagem na tela
  atual: Inventario | null = null;
  resumo: ResumoInventario | null = null;
  itens: InventarioItem[] = [];
  situacao = '';
  busca = '';
  paginaItens = 0;
  totalPaginasItens = 0;
  totalItens = 0;
  // Itens com a contagem sendo gravada
  gravando = new Set<number>();
  private contouNaPagina = false;
  private consultaItens?: Subscription;
  private consultaResumo?: Subscription;
  private esperaBusca?: ReturnType<typeof setTimeout>;

  incluindo = false;
  novo = this.novoVazio();

  folha: Relatorio | null = null;

  confirmacao: 'CONCLUIR' | 'CANCELAR' | null = null;
  erroConfirmacao = '';

  ngOnInit(): void {
    this.carregar();
  }

  // ----- Lista -----

  carregar(): void {
    this.carregando = true;
    this.inventarioService.listar(this.pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.inventarios = resposta.content;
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

  abrir(): void {
    if (!this.unidadeSaudeId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.abrir(this.unidadeSaudeId).subscribe({
      next: (inventario) => {
        this.salvando = false;
        this.unidadeSaudeId = null;
        this.escolher(inventario);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  escolher(inventario: Inventario): void {
    this.toast.limpar();
    this.atual = inventario;
    this.situacao = '';
    this.busca = '';
    this.incluindo = false;
    this.novo = this.novoVazio();
    this.carregarItens(0);
    this.carregarResumo();
  }

  voltar(): void {
    clearTimeout(this.esperaBusca);
    this.consultaItens?.unsubscribe();
    this.consultaResumo?.unsubscribe();
    this.atual = null;
    this.resumo = null;
    this.itens = [];
    this.toast.limpar();
    this.irParaPagina(0);
  }

  // ----- Contagem -----

  aberto(): boolean {
    return this.atual?.status === 'ABERTO';
  }

  carregarItens(pagina: number): void {
    this.consultaItens?.unsubscribe();
    this.paginaItens = pagina;
    this.contouNaPagina = false;
    this.carregando = true;
    this.consultaItens = this.inventarioService
      .itens(this.atual!.id, pagina, this.tamanho, this.situacao, this.busca).subscribe({
        next: (resposta) => {
          this.itens = resposta.content;
          this.totalPaginasItens = resposta.page.totalPages;
          this.totalItens = resposta.page.totalElements;
          this.carregando = false;
        },
        error: (e: HttpErrorResponse) => {
          this.toast.erro(this.textoErro(e));
          this.carregando = false;
        },
      });
  }

  // Em "A contar", os contados saem da lista e os seguintes ocupam esta mesma página
  mudarPaginaItens(pagina: number): void {
    const avancou = pagina > this.paginaItens;
    this.carregarItens(this.situacao === 'A_CONTAR' && this.contouNaPagina && avancou ? this.paginaItens : pagina);
  }

  // Espera o usuário parar de digitar
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.carregarItens(0), 300);
  }

  // Grava ao sair do campo; se não der certo, o campo volta ao que está gravado
  contar(item: InventarioItem, campo: HTMLInputElement): void {
    const quantidade = campo.value === '' ? null : Number(campo.value);
    const desfazer = (mensagem: string) => {
      this.toast.erro(`${this.nomeProduto(item.lote.produto)}, lote ${item.lote.numero}: ${mensagem}`);
      campo.value = item.quantidadeContada?.toString() ?? '';
    };
    if (campo.validity.badInput || (quantidade !== null && !inteiroPositivo(quantidade, true))) {
      desfazer('digite um número inteiro, zero ou maior.');
      return;
    }
    this.toast.limpar();
    this.gravando.add(item.id);
    this.inventarioService.contar(this.atual!.id, item.id, quantidade).subscribe({
      next: (gravado) => {
        this.itens = this.itens.map((i) => (i.id === gravado.id ? gravado : i));
        this.contouNaPagina = true;
        this.gravando.delete(item.id);
        this.carregarResumo();
      },
      error: (e: HttpErrorResponse) => {
        desfazer(this.textoErro(e));
        this.gravando.delete(item.id);
      },
    });
  }

  // Enter passa para o próximo campo da lista
  proximo(campo: HTMLInputElement): void {
    const campos = Array.from(document.querySelectorAll<HTMLInputElement>('.contagem'));
    campos[campos.indexOf(campo) + 1]?.focus();
  }

  novoValido(): boolean {
    return !!this.novo.produtoId && preenchido(this.novo.numeroLote) && !!this.novo.validade;
  }

  incluir(): void {
    if (!this.novoValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.incluir(this.atual!.id, {
      produtoId: this.novo.produtoId!,
      numeroLote: this.novo.numeroLote.trim(),
      validade: this.novo.validade,
    }).subscribe({
      next: (item) => {
        this.toast.sucesso(`Lote ${item.lote.numero} incluído. Digite a quantidade contada.`);
        this.salvando = false;
        this.incluindo = false;
        this.novo = this.novoVazio();
        // Mostra o lote incluído, pronto para contar
        this.situacao = '';
        this.busca = item.lote.numero;
        this.carregarItens(0);
        this.carregarResumo();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.salvando = false;
      },
    });
  }

  // ----- Folha e conclusão -----

  abrirFolha(): void {
    this.toast.limpar();
    this.inventarioService.folha(this.atual!.id).subscribe({
      next: (folha) => (this.folha = folha),
      error: (e: HttpErrorResponse) => this.toast.erro(this.textoErro(e)),
    });
  }

  imprimir(): void {
    window.print();
  }

  pedirConfirmacao(acao: 'CONCLUIR' | 'CANCELAR'): void {
    this.toast.limpar();
    this.erroConfirmacao = '';
    this.confirmacao = acao;
  }

  textoConfirmacao(): string {
    if (this.confirmacao === 'CANCELAR') {
      return 'As contagens digitadas são descartadas e o estoque não muda.';
    }
    const r = this.resumo!;
    const semContar = r.total - r.contados;
    return (r.divergentes ? `Lotes com o saldo acertado: ${r.divergentes}.` : 'Nenhuma diferença: o estoque não muda.')
      + (semContar ? ` Lotes sem contagem, que ficam como estão: ${semContar}.` : '');
  }

  confirmar(texto: string): void {
    const concluir = this.confirmacao === 'CONCLUIR';
    const id = this.atual!.id;
    this.salvando = true;
    this.erroConfirmacao = '';
    (concluir ? this.inventarioService.concluir(id, texto || null) : this.inventarioService.cancelar(id, texto))
      .subscribe({
        next: (inventario) => {
          this.salvando = false;
          this.confirmacao = null;
          this.escolher(inventario);
          this.toast.sucesso(concluir ? 'Inventário concluído. O estoque foi acertado.' : 'Inventário cancelado.');
        },
        error: (e: HttpErrorResponse) => {
          this.erroConfirmacao = this.textoErro(e);
          this.salvando = false;
        },
      });
  }

  private carregarResumo(): void {
    this.consultaResumo?.unsubscribe();
    this.consultaResumo = this.inventarioService.resumo(this.atual!.id).subscribe({
      next: (resumo) => (this.resumo = resumo),
      error: (e: HttpErrorResponse) => this.toast.erro(this.textoErro(e)),
    });
  }

  private novoVazio() {
    return { produtoId: null as number | null, numeroLote: '', validade: '' };
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
