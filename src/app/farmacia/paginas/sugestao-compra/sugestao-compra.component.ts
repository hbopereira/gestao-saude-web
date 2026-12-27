import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ItemPedido, SugestaoCompra } from '../../model/pedido-compra';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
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

  sugestoes = new ListaPaginada<SugestaoCompra>((pagina, tamanho) => {
    this.toast.limpar();
    return this.pedidoCompraService.sugerir(pagina, tamanho, this.filtro);
  }, 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  // Continuam escolhidos ao mudar de página ou de busca
  escolhidos = new Map<number, ItemPedido>();

  nome = (s: { nome: string; concentracao: string | null }) => [s.nome, s.concentracao].filter(Boolean).join(' ');

  ngOnInit(): void {
    this.sugestoes.carregar();
  }

  // As quantidades mudam com os meses: o que estava escolhido deixa de valer
  mudarMeses(): void {
    this.escolhidos.clear();
    this.sugestoes.ir(0);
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
    return this.sugestoes.itens.length > 0 && this.sugestoes.itens.every((s) => this.escolhidos.has(s.produtoId));
  }

  alternarPagina(): void {
    const marcar = !this.todosDaPagina();
    this.sugestoes.itens.filter((s) => this.escolhidos.has(s.produtoId) !== marcar).forEach((s) => this.alternar(s));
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
