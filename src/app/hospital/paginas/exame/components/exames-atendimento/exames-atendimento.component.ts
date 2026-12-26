import { Component, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';

import { ADMIN, MEDICO } from '../../../../../constantes/perfis';
import { AuthService } from '../../../../../seguranca/auth.service';
import { FiltroExame } from '../../exame.service';
import { ListaExamesComponent } from '../lista-exames/lista-exames.component';
import { PedirExameComponent } from '../pedir-exame/pedir-exame.component';

// Os exames de um paciente, na consulta e na ficha do internado
@Component({
  selector: 'app-exames-atendimento',
  imports: [ListaExamesComponent, NgIf, PedirExameComponent],
  templateUrl: './exames-atendimento.component.html',
})
export class ExamesAtendimentoComponent implements OnInit {
  private auth = inject(AuthService);

  atendimentoId = input.required<number>();
  paciente = input.required<string>();
  // Depois da saída a lista continua, sem novos pedidos
  aberto = input(true);
  // Há exame sem resultado: a tela avisa antes da alta
  pendentes = output<boolean>();

  private lista = viewChild.required(ListaExamesComponent);

  ehMedico = this.auth.temPerfil([ADMIN, MEDICO]);
  filtro: FiltroExame = {};
  pedindo = false;

  ngOnInit(): void {
    this.filtro = { atendimentoId: this.atendimentoId() };
  }

  pedido(): void {
    this.pedindo = false;
    this.lista().carregar();
  }
}
