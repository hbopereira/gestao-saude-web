import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { STATUS_REQUISICAO } from '../../constantes/status-requisicao';
import { STATUS_TRANSFERENCIA } from '../../constantes/status-transferencia';
import { Requisicao } from '../../model/requisicao';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
import { nomeProduto } from '../../util/produto';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { AtenderRequisicaoComponent } from './components/atender-requisicao/atender-requisicao.component';
import { CancelarRequisicaoComponent } from './components/cancelar-requisicao/cancelar-requisicao.component';
import { NovaRequisicaoComponent } from './components/nova-requisicao/nova-requisicao.component';
import { RequisicaoService } from './requisicao.service';

// Uma unidade pede e a outra atende. O pedido não mexe no estoque: atender gera a transferência
@Component({
  selector: 'app-requisicao',
  imports: [
    AtenderRequisicaoComponent, BuscaSelectComponent, CancelarRequisicaoComponent, DatePipe, FormsModule, NgFor, NgIf,
    NovaRequisicaoComponent, PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './requisicao.component.html',
})
export class RequisicaoComponent implements OnInit {
  private requisicaoService = inject(RequisicaoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  nomeProduto = nomeProduto;
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;
  listaStatus = STATUS_REQUISICAO;

  requisicoes = new ListaPaginada<Requisicao>((pagina, tamanho) =>
    this.requisicaoService.listar(pagina, tamanho, this.filtroStatus, this.filtroUnidadeId), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  filtroStatus = 'PENDENTE';
  filtroUnidadeId: number | null = null;

  atendendo: Requisicao | null = null;
  cancelando: Requisicao | null = null;
  salvando = false;

  ngOnInit(): void {
    this.requisicoes.carregar();
  }

  abrirAtendimento(requisicao: Requisicao): void {
    this.toast.limpar();
    // Cópia: clicar de novo na mesma requisição busca os lotes outra vez
    this.atendendo = { ...requisicao };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  fecharAtendimento(): void {
    this.atendendo = null;
    this.requisicoes.carregar();
  }

  abrirCancelamento(requisicao: Requisicao): void {
    this.toast.limpar();
    this.cancelando = requisicao;
  }

  cancelou(): void {
    if (this.atendendo?.id === this.cancelando?.id) {
      this.atendendo = null;
    }
    this.cancelando = null;
    this.requisicoes.carregar();
  }

  status(valor: string) {
    return STATUS_REQUISICAO.find((s) => s.valor === valor);
  }

  statusTransferencia(valor: string): string {
    return STATUS_TRANSFERENCIA.find((s) => s.valor === valor)?.descricao.toLowerCase() ?? valor;
  }
}
