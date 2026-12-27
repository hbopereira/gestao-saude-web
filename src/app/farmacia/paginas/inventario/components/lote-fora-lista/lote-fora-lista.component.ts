import { Component, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { InventarioItem } from '../../../../model/inventario';
import { nomeProduto } from '../../../../util/produto';
import { ProdutoService } from '../../../produto/produto.service';
import { InventarioService } from '../../inventario.service';

// Inclui na contagem um lote achado na prateleira que o sistema não listou
@Component({
  selector: 'app-lote-fora-lista',
  imports: [BuscaSelectComponent, FormsModule],
  templateUrl: './lote-fora-lista.component.html',
})
export class LoteForaListaComponent {
  private inventarioService = inject(InventarioService);
  private produtoService = inject(ProdutoService);
  private toast = inject(ToastService);

  inventarioId = input.required<number>();
  incluido = output<InventarioItem>();

  // Inclui inativos, que ainda podem ter estoque para contar
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listarResumos(pagina, 20, texto);
  nomeProduto = nomeProduto;

  novo = this.novoVazio();
  salvando = false;

  valido(): boolean {
    return !!this.novo.produtoId && preenchido(this.novo.numeroLote) && !!this.novo.validade;
  }

  incluir(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.incluir(this.inventarioId(), {
      produtoId: this.novo.produtoId!,
      numeroLote: this.novo.numeroLote.trim(),
      validade: this.novo.validade,
    }).subscribe({
      next: (item) => {
        this.toast.sucesso(`Lote ${item.lote.numero} incluído. Digite a quantidade contada.`);
        this.salvando = false;
        this.novo = this.novoVazio();
        this.incluido.emit(item);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  private novoVazio() {
    return { produtoId: null as number | null, numeroLote: '', validade: '' };
  }
}
