import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { STATUS_PEDIDO_COMPRA } from '../../constantes/status-pedido-compra';
import { FornecedorResumo } from '../../model/fornecedor';
import { PedidoCompra } from '../../model/pedido-compra';
import { Relatorio } from '../../../model/relatorio';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
import { hoje } from '../../../util/validacoes';
import { nomeProduto } from '../../util/produto';
import { FornecedorService } from '../fornecedor/fornecedor.service';
import { EncerrarPedidoComponent } from './components/encerrar-pedido/encerrar-pedido.component';
import { NovoPedidoComponent } from './components/novo-pedido/novo-pedido.component';
import { PedidoCompraService } from './pedido-compra.service';
import { folhaDoPedido } from './util/folha-pedido';

// O pedido não mexe no estoque: quem dá entrada é a nota fiscal lançada a partir dele
@Component({
  selector: 'app-pedido-compra',
  imports: [
    BuscaSelectComponent, DatePipe, DecimalPipe, EncerrarPedidoComponent, FolhaRelatorioComponent, FormsModule,
    NgFor, NgIf, NovoPedidoComponent, PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './pedido-compra.component.html',
})
export class PedidoCompraComponent implements OnInit {
  private pedidoCompraService = inject(PedidoCompraService);
  private fornecedorService = inject(FornecedorService);
  private toast = inject(ToastService);

  // No filtro entram também os inativos, que podem ter pedidos antigos
  buscarTodosFornecedores = (texto: string, pagina: number) => this.fornecedorService.listarResumos(pagina, 20, texto);
  nomeProduto = nomeProduto;
  rotuloFornecedor = (f: FornecedorResumo) => f.razaoSocial;
  hoje = hoje();

  pedidos = new ListaPaginada<PedidoCompra>((pagina, tamanho) =>
    this.pedidoCompraService.listar(pagina, tamanho, this.filtroFornecedorId, this.emAberto), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  emAberto = true;
  filtroFornecedorId: number | null = null;

  folha: Relatorio | null = null;
  encerrando: PedidoCompra | null = null;

  ngOnInit(): void {
    this.pedidos.carregar();
  }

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
    this.folha = folhaDoPedido(pedido);
    window.scrollTo({ top: 0 });
  }

  imprimir(): void {
    window.print();
  }

  abrirEncerramento(pedido: PedidoCompra): void {
    this.toast.limpar();
    this.encerrando = pedido;
  }

  encerrou(): void {
    this.encerrando = null;
    this.pedidos.carregar();
  }
}
