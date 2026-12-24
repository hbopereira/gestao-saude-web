import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { ItemPedido, SugestaoCompra } from '../../model/pedido-compra';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { inteiroPositivo } from '../../../util/validacoes';
import { PedidoCompraService } from '../pedido-compra/pedido-compra.service';

@Component({
  selector: 'app-sugestao-compra',
  imports: [DecimalPipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './sugestao-compra.component.html',
})
export class SugestaoCompraComponent implements OnInit {
  private pedidoCompraService = inject(PedidoCompraService);
  private router = inject(Router);
  private toast = inject(ToastService);

  opcoesMeses = [1, 2, 3, 6, 12];
  filtro = { mesesConsumo: 3, mesesCobertura: 3, busca: '', todos: false };

  sugestoes: SugestaoCompra[] = [];
  // Continuam escolhidos ao mudar de página ou de busca
  escolhidos = new Map<number, ItemPedido>();

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = false;
  private consulta?: Subscription;
  private esperaBusca?: ReturnType<typeof setTimeout>;

  nome = (s: { nome: string; concentracao: string | null }) => [s.nome, s.concentracao].filter(Boolean).join(' ');

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.toast.limpar();
    this.consulta = this.pedidoCompraService.sugerir(this.pagina, this.tamanho, this.filtro).subscribe({
      next: (resposta) => {
        this.sugestoes = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.');
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  // As quantidades mudam com os meses: o que estava escolhido deixa de valer
  mudarMeses(): void {
    this.escolhidos.clear();
    this.irParaPagina(0);
  }

  // Espera o usuário parar de digitar
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.irParaPagina(0), 300);
  }

  alternar(s: SugestaoCompra): void {
    if (this.escolhidos.delete(s.produtoId)) {
      return;
    }
    this.escolhidos.set(s.produtoId, {
      produto: { id: s.produtoId, nome: s.nome, concentracao: s.concentracao },
      quantidade: s.sugerido || null,
      valorUnitario: null,
    });
  }

  todosDaPagina(): boolean {
    return this.sugestoes.length > 0 && this.sugestoes.every((s) => this.escolhidos.has(s.produtoId));
  }

  alternarPagina(): void {
    const marcar = !this.todosDaPagina();
    this.sugestoes.filter((s) => this.escolhidos.has(s.produtoId) !== marcar).forEach((s) => this.alternar(s));
  }

  podeCriar(): boolean {
    return this.escolhidos.size > 0 && [...this.escolhidos.values()].every((i) => inteiroPositivo(i.quantidade));
  }

  criarPedido(): void {
    if (this.podeCriar()) {
      this.pedidoCompraService.guardarRascunho([...this.escolhidos.values()]);
      this.router.navigateByUrl('/farmacia/pedidos-compra');
    }
  }
}
