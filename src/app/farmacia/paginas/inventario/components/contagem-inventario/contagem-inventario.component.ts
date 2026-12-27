import { Component, OnDestroy, OnInit, inject, model, output } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { Relatorio } from '../../../../../model/relatorio';
import { FolhaRelatorioComponent } from '../../../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { inteiroPositivo } from '../../../../../util/validacoes';
import { STATUS_INVENTARIO } from '../../../../constantes/status-inventario';
import { Inventario, InventarioItem, ResumoInventario } from '../../../../model/inventario';
import { nomeProduto } from '../../../../util/produto';
import { InventarioService } from '../../inventario.service';
import { AcaoInventario, FinalizarInventarioComponent } from '../finalizar-inventario/finalizar-inventario.component';
import { LoteForaListaComponent } from '../lote-fora-lista/lote-fora-lista.component';

// Um inventário aberto na tela: a contagem lote a lote, a folha para imprimir e a conclusão
@Component({
  selector: 'app-contagem-inventario',
  imports: [
    DatePipe, DecimalPipe, FinalizarInventarioComponent, FolhaRelatorioComponent, FormsModule, LoteForaListaComponent,
    NgClass, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './contagem-inventario.component.html',
})
export class ContagemInventarioComponent implements OnInit, OnDestroy {
  private inventarioService = inject(InventarioService);
  private toast = inject(ToastService);

  inventario = model.required<Inventario>();
  voltar = output<void>();

  nomeProduto = nomeProduto;
  resumo: ResumoInventario | null = null;
  situacao = '';
  busca = '';
  lotes = new ListaPaginada<InventarioItem>((pagina, tamanho) => {
    this.contouNaPagina = false;
    return this.inventarioService.itens(this.inventario().id, pagina, tamanho, this.situacao, this.busca);
  }, 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  // Itens com a contagem sendo gravada
  gravando = new Set<number>();
  private contouNaPagina = false;
  private consultaResumo?: Subscription;

  incluindo = false;
  folha: Relatorio | null = null;
  finalizando: AcaoInventario | null = null;

  ngOnInit(): void {
    this.lotes.carregar();
    this.carregarResumo();
  }

  ngOnDestroy(): void {
    this.consultaResumo?.unsubscribe();
  }

  aberto(): boolean {
    return this.inventario().status === 'ABERTO';
  }

  status(valor: string) {
    return STATUS_INVENTARIO.find((s) => s.valor === valor);
  }

  // ----- Contagem -----

  // Em "A contar", os contados saem da lista e os seguintes ocupam esta mesma página
  mudarPagina(pagina: number): void {
    const avancou = pagina > this.lotes.pagina;
    this.lotes.ir(this.situacao === 'A_CONTAR' && this.contouNaPagina && avancou ? this.lotes.pagina : pagina);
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
    this.inventarioService.contar(this.inventario().id, item.id, quantidade).subscribe({
      next: (gravado) => {
        this.lotes.itens = this.lotes.itens.map((i) => (i.id === gravado.id ? gravado : i));
        this.contouNaPagina = true;
        this.gravando.delete(item.id);
        this.carregarResumo();
      },
      error: (e: HttpErrorResponse) => {
        desfazer(textoErro(e));
        this.gravando.delete(item.id);
      },
    });
  }

  // Enter passa para o próximo campo da lista
  proximo(campo: HTMLInputElement): void {
    const campos = Array.from(document.querySelectorAll<HTMLInputElement>('.contagem'));
    campos[campos.indexOf(campo) + 1]?.focus();
  }

  // Mostra o lote incluído, pronto para contar
  incluiu(item: InventarioItem): void {
    this.incluindo = false;
    this.mostrar(item.lote.numero);
  }

  // ----- Folha e conclusão -----

  abrirFolha(): void {
    this.toast.limpar();
    this.inventarioService.folha(this.inventario().id).subscribe({
      next: (folha) => (this.folha = folha),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  imprimir(): void {
    window.print();
  }

  pedirConfirmacao(acao: AcaoInventario): void {
    this.toast.limpar();
    this.finalizando = acao;
  }

  finalizou(inventario: Inventario): void {
    this.finalizando = null;
    this.incluindo = false;
    this.inventario.set(inventario);
    this.mostrar('');
  }

  private mostrar(busca: string): void {
    this.situacao = '';
    this.busca = busca;
    this.lotes.ir(0);
    this.carregarResumo();
  }

  private carregarResumo(): void {
    this.consultaResumo?.unsubscribe();
    this.consultaResumo = this.inventarioService.resumo(this.inventario().id).subscribe({
      next: (resumo) => (this.resumo = resumo),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }
}
