import { Component, OnChanges, inject, input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ListaPaginada } from '../../../../../util/lista-paginada';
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
export class ListaRetornoComponent implements OnChanges {
  private retornoService = inject(RetornoService);

  local = input.required<LocalRetorno>();
  unidadeId = input<number | null>(null);

  concluidos = false;
  lista = new ListaPaginada<ItemRetorno>((pagina, tamanho) =>
    this.retornoService.listar(this.local(), this.concluidos, this.unidadeId(), pagina, tamanho), 10);
  registrando: ItemRetorno | null = null;

  hoje = hoje();
  formatarTelefone = formatarTelefone;

  // Roda na abertura e quando muda o posto escolhido
  ngOnChanges(): void {
    this.lista.ir(0);
  }

  mostrar(concluidos: boolean): void {
    this.concluidos = concluidos;
    this.lista.itens = [];
    this.lista.ir(0);
  }

  carregar(): void {
    this.lista.carregar();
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
