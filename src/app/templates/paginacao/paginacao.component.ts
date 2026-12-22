import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';

// Paginação usada em todas as listagens; aparece mesmo com uma página só, com os botões desligados
@Component({
  selector: 'app-paginacao',
  imports: [NgIf],
  templateUrl: './paginacao.component.html',
})
export class PaginacaoComponent {
  @Input() pagina = 0;
  @Input() totalPaginas = 0;
  @Input() totalRegistros = 0;
  @Input() descricao = 'registros';
  @Output() mudarPagina = new EventEmitter<number>();
}
