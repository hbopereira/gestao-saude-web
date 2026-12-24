import { Component, OnChanges, OnDestroy, inject, input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { textoErro } from '../../../../../util/erros';
import { formatarTelefone, hoje } from '../../../../../util/validacoes';
import { ItemRetorno, LocalRetorno } from '../../../../model/alta';
import { RetornoService } from '../../retorno.service';
import { RegistrarRetornoComponent } from '../registrar-retorno/registrar-retorno.component';

// Pacientes que saíram do hospital e precisam voltar. Usada pelo posto e pela recepção do hospital
@Component({
  selector: 'app-lista-retorno',
  imports: [DatePipe, NgFor, NgIf, PaginacaoComponent, RegistrarRetornoComponent, TabelaCartoesDirective],
  templateUrl: './lista-retorno.component.html',
})
export class ListaRetornoComponent implements OnChanges, OnDestroy {
  private retornoService = inject(RetornoService);

  local = input.required<LocalRetorno>();
  unidadeId = input<number | null>(null);

  concluidos = false;
  itens: ItemRetorno[] = [];
  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';
  registrando: ItemRetorno | null = null;

  hoje = hoje();
  formatarTelefone = formatarTelefone;
  private busca?: Subscription;

  // Roda na abertura e quando muda o posto escolhido
  ngOnChanges(): void {
    this.irParaPagina(0);
  }

  ngOnDestroy(): void {
    this.busca?.unsubscribe();
  }

  mostrar(concluidos: boolean): void {
    this.concluidos = concluidos;
    this.itens = [];
    this.irParaPagina(0);
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.carregando = true;
    this.busca = this.retornoService.listar(this.local(), this.concluidos, this.unidadeId(), this.pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.itens = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
        this.erro = '';
        // O registro tirou o último da página
        if (this.itens.length === 0 && this.pagina > 0) {
          this.irParaPagina(Math.max(0, this.totalPaginas - 1));
        }
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  passou(item: ItemRetorno): boolean {
    return item.ate < this.hoje;
  }

  textoFarmacia(item: ItemRetorno): string {
    const f = item.farmacia;
    return !f || !f.itens ? 'Sem receita para retirar' : f.entregues === 0 ? 'Não retirou'
      : f.entregues >= f.itens ? 'Retirou tudo' : `Retirou ${f.entregues} de ${f.itens} medicamentos`;
  }
}
