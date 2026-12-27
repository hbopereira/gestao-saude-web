import { Component, OnInit, inject, input, output } from '@angular/core';
import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { ItemLancado } from '../../../../model/nota-fiscal';
import { nomeProduto } from '../../../../util/produto';
import { NotaFiscalService } from '../../nota-fiscal.service';

// Itens de uma nota já lançada, buscados só quando ela é aberta na tabela
@Component({
  selector: 'app-itens-lancados',
  imports: [CurrencyPipe, DatePipe, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './itens-lancados.component.html',
})
export class ItensLancadosComponent implements OnInit {
  private notaService = inject(NotaFiscalService);
  private toast = inject(ToastService);

  notaId = input.required<number>();
  falhou = output<void>();

  nomeProduto = nomeProduto;
  itens = new ListaPaginada<ItemLancado>((pagina, tamanho) =>
    this.notaService.itens(this.notaId(), pagina, tamanho), 20, {
    aoFalhar: (erro) => {
      this.toast.erro(erro);
      this.falhou.emit();
    },
  });

  ngOnInit(): void {
    this.itens.carregar();
  }
}
