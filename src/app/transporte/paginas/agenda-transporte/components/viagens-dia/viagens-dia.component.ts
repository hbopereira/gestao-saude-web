import { Component, HostListener, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';

import { formatarPlaca, hoje } from '../../../../../util/validacoes';
import { STATUS_VIAGEM } from '../../../../constantes/transporte';
import { VeiculoResumo, Viagem } from '../../../../model/transporte';
import { atraso, diaNaAgenda, saidaAtrasada } from '../../../viagem/util/ocupacao';
import { LinhaAgenda, saiEm } from '../../util/agenda';

// Os carros da página com as viagens do dia. Só mostra e avisa o que foi clicado: quem age é a agenda
@Component({
  selector: 'app-viagens-dia',
  imports: [DatePipe, NgFor, NgIf, RouterLink],
  templateUrl: './viagens-dia.component.html',
})
export class ViagensDiaComponent {
  linhas = input.required<LinhaAgenda[]>();
  dia = input.required<string>();
  nomes = input.required<(v: Viagem) => string>();
  carregando = input(false);
  erro = input(false);

  agendar = output<VeiculoResumo>();
  ver = output<Viagem>();
  // A saída ou a chegada, conforme a situação da viagem
  registrar = output<Viagem>();
  adicionarPessoa = output<Viagem>();
  alterar = output<Viagem>();
  imprimirLista = output<Viagem>();
  cancelar = output<Viagem>();
  corrigir = output<Viagem>();

  // Id da viagem com o menu Mais aberto
  maisDe: number | null = null;

  atraso = atraso;
  diaNaAgenda = diaNaAgenda;
  formatarPlaca = formatarPlaca;
  saidaAtrasada = saidaAtrasada;
  saiEm = saiEm;
  porId = (_: number, v: Viagem) => v.id;
  porVeiculo = (_: number, l: LinhaAgenda) => l.veiculo.id!;

  // O clique no próprio botão Mais não chega aqui
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  fecharMais(): void {
    this.maisDe = null;
  }

  // A saída só pode ser registrada a partir do dia marcado
  chegouODia(v: Viagem): boolean {
    return v.saidaPrevista.substring(0, 10) <= hoje();
  }

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  // Viagem de mais de um dia mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(this.dia()) ? 'HH:mm' : 'dd/MM HH:mm';
  }
}
