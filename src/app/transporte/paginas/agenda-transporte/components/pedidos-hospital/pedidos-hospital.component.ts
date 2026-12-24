import { Component, OnDestroy, OnInit, inject, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { textoErro } from '../../../../../util/erros';
import { acompanharHora } from '../../../../../util/relogio';
import { PedidoAmbulancia } from '../../../../model/transporte';
import { necessidades } from '../../../viagem/util/pedido';
import { PedidoAmbulanciaService } from './pedido-ambulancia.service';

// Aviso no alto da agenda: transferências do hospital esperando ambulância. Some quando não há nenhuma
@Component({
  selector: 'app-pedidos-hospital',
  imports: [DatePipe, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './pedidos-hospital.component.html',
})
export class PedidosHospitalComponent implements OnInit, OnDestroy {
  private pedidoService = inject(PedidoAmbulanciaService);

  agendar = output<PedidoAmbulancia>();
  // Id da viagem que o hospital não precisa mais
  cancelarViagem = output<number>();

  pedidos: PedidoAmbulancia[] = [];
  pagina = 0;
  tamanho = 5;
  totalPaginas = 0;
  totalRegistros = 0;
  erro = '';
  necessidades = necessidades;
  private consulta?: Subscription;

  constructor() {
    acompanharHora(() => this.carregar());
  }

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    this.consulta?.unsubscribe();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.consulta = this.pedidoService.listar(this.pagina, this.tamanho).subscribe({
      next: (r) => {
        this.pedidos = r.content;
        this.totalPaginas = r.page.totalPages;
        this.totalRegistros = r.page.totalElements;
        this.erro = '';
        if (!this.pedidos.length && this.pagina > 0) {
          this.irParaPagina(Math.max(0, this.totalPaginas - 1));
        }
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  ha(p: PedidoAmbulancia): string {
    const minutos = Math.max(0, Math.floor((Date.now() - new Date(p.solicitadoEm).getTime()) / 60_000));
    return minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h`;
  }
}
