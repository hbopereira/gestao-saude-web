import { Component, OnChanges, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { Dispensacao, ItemDispensado } from '../../model/dispensacao';
import { nomeProduto } from '../../../../util/produto';
import { SaidaEstoqueService } from '../../../saida-estoque/saida-estoque.service';
import { DispensacaoService } from '../../dispensacao.service';
import { documentoPaciente } from '../../util/documento-paciente';
import { AuthService } from '../../../../../seguranca/auth.service';

// O que já foi entregue, de um paciente ou de todos, com o estorno de cada item
@Component({
  selector: 'app-historico-dispensacoes',
  imports: [DatePipe, EstornoComponent, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './historico-dispensacoes.component.html',
})
export class HistoricoDispensacoesComponent implements OnChanges {
  auth = inject(AuthService);
  private dispensacaoService = inject(DispensacaoService);
  private saidaService = inject(SaidaEstoqueService);
  private toast = inject(ToastService);

  // Sem paciente, mostra as últimas de todos
  pacienteId = input<number | null>(null);
  estornado = output<void>();

  documentoPaciente = documentoPaciente;
  dispensacoes = new ListaPaginada<Dispensacao>((pagina, tamanho) =>
    this.dispensacaoService.listar(pagina, tamanho, this.pacienteId()), { aoFalhar: (erro) => this.toast.erro(erro) });

  estornando: ItemDispensado | null = null;
  salvandoEstorno = false;
  erroEstorno = '';

  ngOnChanges(): void {
    this.dispensacoes.ir(0);
  }

  abrirEstorno(item: ItemDispensado): void {
    this.toast.limpar();
    this.erroEstorno = '';
    this.estornando = item;
  }

  descricaoEstorno(item: ItemDispensado): string {
    return `${this.descricaoItem(item)}. A quantidade volta para o saldo do lote.`;
  }

  confirmarEstorno(motivo: string): void {
    this.salvandoEstorno = true;
    this.erroEstorno = '';
    this.saidaService.estornar(this.estornando!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso('Item estornado.');
        this.salvandoEstorno = false;
        this.estornando = null;
        this.dispensacoes.carregar();
        this.estornado.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erroEstorno = textoErro(e);
        this.salvandoEstorno = false;
      },
    });
  }

  descricaoItem(item: ItemDispensado): string {
    return `${item.quantidade} de ${nomeProduto(item.lote.produto)}, lote ${item.lote.numero}`;
  }
}
