import { Component, DestroyRef, OnInit, TemplateRef, inject, input, output } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { atualizarSempre } from '../../../../../util/atualizacao';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { SITUACOES, RISCOS } from '../../../../constantes/hospital';
import { ItemFila, StatusAtendimento } from '../../../../model/atendimento';
import { textoAmbulancia } from '../../../../util/ambulancia';
import { horaOuDia, minutosDesde, outroDia, textoMinutos, textoOutroDia } from '../../../../util/tempo';
import { ConfiguracaoHospitalService } from '../../../configuracao-hospital/configuracao-hospital.service';
import { AtendimentoService } from '../../atendimento.service';

const ATUALIZAR_A_CADA = 15_000;

// Lista de quem está no pronto-atendimento, com a cor e a espera. Usada pela recepção, enfermagem e médico;
// cada tela passa os próprios botões em [acoes]
@Component({
  selector: 'app-fila',
  imports: [NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './fila.component.html',
})
export class FilaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private destroyRef = inject(DestroyRef);

  status = input.required<StatusAtendimento[]>();
  // Nulo traz os do papel e os do sistema. No papel não há espera a contar: mostra o que falta digitar
  noPapel = input<boolean | null>(null);
  // O último que chegou no topo, em vez do mais grave
  recentes = input(false);
  vazio = input('Ninguém no momento');
  acoes = input<TemplateRef<{ $implicit: ItemFila }>>();
  // A tela atualiza os totais junto com a lista
  atualizada = output<void>();

  lista = new ListaPaginada<ItemFila>((pagina, tamanho) =>
    this.atendimentoService.fila(this.status(), this.noPapel(), this.recentes(), pagina, tamanho), { aoCarregar: () => this.atualizada.emit() });

  horaOuDia = horaOuDia;
  outroDia = outroDia;
  textoOutroDia = textoOutroDia;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porId = (_: number, item: { id: number }) => item.id;
  textoAmbulancia = textoAmbulancia;
  situacao = (status: string) => SITUACOES[status] ?? status;
  risco = (item: ItemFila) => RISCOS.find((r) => r.valor === item.risco);

  private prazos = new Map<string, number>();

  ngOnInit(): void {
    this.configuracaoService.prazos().subscribe({
      next: (prazos) => (this.prazos = new Map(prazos.map((p) => [p.risco, p.minutos]))),
      // Sem os prazos a lista funciona; só não marca o atraso
      error: () => {},
    });
    this.carregar();
    atualizarSempre(ATUALIZAR_A_CADA, this.destroyRef, () => this.carregar());
  }

  carregar(): void {
    this.lista.carregar();
  }

  // Volta à primeira página, onde está quem acabou de chegar
  mostrarInicio(): void {
    this.lista.ir(0);
  }

  // Para a aba avisar mesmo com a lista escondida
  comExamesProntos(): boolean {
    return this.lista.itens.some((i) => i.exames > 0 && i.exames === i.examesProntos);
  }

  textoExames(item: ItemFila): string {
    return item.exames === 1 ? (item.examesProntos ? 'Exame pronto' : 'Esperando exame') : `${item.examesProntos} de ${item.exames} exames prontos`;
  }

  naEspera(item: ItemFila): boolean {
    return item.status === 'AGUARDANDO_CLASSIFICACAO' || item.status === 'AGUARDANDO_MEDICO';
  }

  espera(item: ItemFila): string {
    return textoMinutos(minutosDesde(item.chegadaEm));
  }

  prazo(item: ItemFila): number | undefined {
    return item.risco ? this.prazos.get(item.risco) : undefined;
  }

  textoPrazo(item: ItemFila): string {
    const prazo = this.prazo(item);
    return prazo === undefined ? '' : prazo === 0 ? 'imediato' : `prazo ${textoMinutos(prazo)}`;
  }

  atrasado(item: ItemFila): boolean {
    const prazo = this.prazo(item);
    return item.status === 'AGUARDANDO_MEDICO' && prazo !== undefined && minutosDesde(item.chegadaEm) > prazo;
  }
}
