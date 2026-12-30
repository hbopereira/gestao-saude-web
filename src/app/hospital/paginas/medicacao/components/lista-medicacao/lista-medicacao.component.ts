import { Component, DestroyRef, OnInit, TemplateRef, inject, input, output } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { atualizarSempre } from '../../../../../util/atualizacao';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { STATUS_MEDICACAO, descricaoVia } from '../../../../constantes/medicacao';
import { Medicacao } from '../../../../model/medicacao';
import { horaOuDia } from '../../../../util/tempo';
import { FiltroMedicacao, MedicacaoService } from '../../medicacao.service';

const ATUALIZAR_A_CADA = 15_000;

// Medicações da enfermagem ou de um atendimento; cada tela passa os próprios botões em [acoes]
@Component({
  selector: 'app-lista-medicacao',
  imports: [NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './lista-medicacao.component.html',
})
export class ListaMedicacaoComponent implements OnInit {
  private medicacaoService = inject(MedicacaoService);
  private destroyRef = inject(DestroyRef);

  filtro = input.required<FiltroMedicacao>();
  vazio = input('Nenhuma medicação');
  // Dentro da consulta o paciente já está escrito na tela
  comPaciente = input(true);
  // Sem nada para mostrar, só o texto no lugar da tabela
  compacta = input(false);
  // Nos atendimentos anteriores: nada muda mais, e a lista não se atualiza sozinha
  soLeitura = input(false);
  acoes = input<TemplateRef<{ $implicit: Medicacao }>>();
  atualizada = output<number>();

  lista = new ListaPaginada<Medicacao>((pagina, tamanho) =>
    this.medicacaoService.listar(pagina, tamanho, this.filtro()), { aoCarregar: () => this.atualizada.emit(this.lista.totalRegistros) });

  horaOuDia = horaOuDia;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porId = (_: number, item: { id: number }) => item.id;
  descricaoVia = descricaoVia;
  status = (valor: string) => STATUS_MEDICACAO.find((s) => s.valor === valor);

  ngOnInit(): void {
    this.carregar();
    if (!this.soLeitura()) {
      atualizarSempre(ATUALIZAR_A_CADA, this.destroyRef, () => this.carregar());
    }
  }

  carregar(): void {
    this.lista.carregar();
  }

  colunas(): number {
    return 2 + (this.comPaciente() ? 1 : 0) + (this.acoes() ? 1 : 0);
  }
}
