import { Component, OnInit, inject, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ListaPaginada } from '../../../../../util/lista-paginada';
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
export class PedidosHospitalComponent implements OnInit {
  private pedidoService = inject(PedidoAmbulanciaService);

  agendar = output<PedidoAmbulancia>();
  // Id da viagem que o hospital não precisa mais
  cancelarViagem = output<number>();

  pedidos = new ListaPaginada<PedidoAmbulancia>((pagina, tamanho) => this.pedidoService.listar(pagina, tamanho), 5);
  necessidades = necessidades;

  constructor() {
    acompanharHora(() => this.carregar());
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.pedidos.carregar();
  }

  ha(p: PedidoAmbulancia): string {
    const minutos = Math.max(0, Math.floor((Date.now() - new Date(p.solicitadoEm).getTime()) / 60_000));
    return minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h`;
  }
}
