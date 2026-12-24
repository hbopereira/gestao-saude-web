import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Lote } from '../../model/lote';
import { Produto } from '../../model/produto';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { SaldoLoteService } from './saldo-lote.service';

// Lotes que vencem neste prazo aparecem em destaque
const DIAS_ALERTA_VENCIMENTO = 30;

@Component({
  selector: 'app-saldo-lote',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './saldo-lote.component.html',
})
export class SaldoLoteComponent implements OnInit {
  private saldoLoteService = inject(SaldoLoteService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Filtros: buscam no servidor, 20 por página; inclui inativos, que ainda podem ter lotes
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto);
  rotuloProduto = (p: Produto) => this.nomeProduto(p);
  rotuloUnidade = (u: UnidadeSaude) => u.nome;

  lotes: Lote[] = [];
  filtroProdutoId: number | null = null;
  filtroUnidadeId: number | null = null;

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.toast.limpar();
    this.saldoLoteService.listar(this.pagina, this.tamanho, this.filtroProdutoId, this.filtroUnidadeId).subscribe({
      next: (resposta) => {
        this.lotes = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregando = false;
      },
    });
  }

  filtrar(): void {
    this.pagina = 0;
    this.carregar();
  }

  limparFiltros(): void {
    this.filtroProdutoId = null;
    this.filtroUnidadeId = null;
    this.filtrar();
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  diasParaVencer(validade: string): number {
    const [ano, mes, dia] = validade.split('-').map(Number);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    return Math.round((new Date(ano, mes - 1, dia).getTime() - hoje.getTime()) / 86_400_000);
  }

  alerta(lote: Lote): { texto: string; cor: string } | null {
    const dias = this.diasParaVencer(lote.validade);
    if (dias < 0) {
      return { texto: 'Vencido', cor: 'text-bg-danger' };
    }
    if (dias <= DIAS_ALERTA_VENCIMENTO) {
      return { texto: dias === 0 ? 'Vence hoje' : `Vence em ${dias} dias`, cor: 'text-bg-warning' };
    }
    if (lote.quantidade === 0) {
      return { texto: 'Sem saldo', cor: 'text-bg-secondary' };
    }
    return null;
  }

  nomeProduto(produto: Produto | { id: number }): string {
    const p = produto as Produto;
    return [p.nome, p.concentracao].filter(Boolean).join(' ');
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.');
  }
}
