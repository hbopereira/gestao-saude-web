import { Component, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';

import { ADMIN, MEDICO } from '../../../../../constantes/perfis';
import { AuthService } from '../../../../../seguranca/auth.service';
import { Exame, SituacaoExames } from '../../../../model/exame';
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
  // Na coluna lateral da consulta: uma informação embaixo da outra
  compacta = input(false);
  // O que está sem resultado: a tela avisa antes da alta
  situacao = output<SituacaoExames>();
  // O pedido do exame para depois da alta
  imprimir = output<void>();

  private lista = viewChild.required(ListaExamesComponent);

  ehMedico = this.auth.temPerfil([ADMIN, MEDICO]);
  filtro: FiltroExame = {};
  anteriores: FiltroExame = {};
  temAnteriores = false;
  comPedido = false;
  pedindo = false;

  ngOnInit(): void {
    this.filtro = { atendimentoId: this.atendimentoId() };
    this.anteriores = { anterioresA: this.atendimentoId(), status: ['PEDIDO', 'FEITO', 'PRONTO'] };
  }

  atualizou(itens: Exame[]): void {
    const pedidos = itens.filter((e) => e.status === 'PEDIDO');
    this.comPedido = pedidos.some((e) => e.fazerAte);
    this.situacao.emit({ porFazer: pedidos.filter((e) => !e.fazerAte), esperando: itens.some((e) => e.status === 'FEITO'), paraDepois: this.comPedido });
  }

  carregar(): void {
    this.lista().carregar();
  }

  pedido(): void {
    this.pedindo = false;
    this.carregar();
  }
}
