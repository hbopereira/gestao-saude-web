import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Lote } from '../../model/lote';
import { ProdutoResumo } from '../../model/produto';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { SaldoLoteService } from './saldo-lote.service';
import { ListaPaginada } from '../../../util/lista-paginada';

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
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listarResumos(pagina, 20, texto);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto);
  rotuloProduto = (p: ProdutoResumo) => this.nomeProduto(p);
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;

  lotes = new ListaPaginada<Lote>((pagina, tamanho) => {
    this.toast.limpar();
    return this.saldoLoteService.listar(pagina, tamanho, this.filtroProdutoId, this.filtroUnidadeId);
  }, 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  filtroProdutoId: number | null = null;
  filtroUnidadeId: number | null = null;

  ngOnInit(): void {
    this.lotes.carregar();
  }

  filtrar(): void {
    this.lotes.ir(0);
  }

  limparFiltros(): void {
    this.filtroProdutoId = null;
    this.filtroUnidadeId = null;
    this.filtrar();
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

  nomeProduto(produto: ProdutoResumo): string {
    return [produto.nome, produto.concentracao].filter(Boolean).join(' ');
  }
}
