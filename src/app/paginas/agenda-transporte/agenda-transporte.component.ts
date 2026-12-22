import { Component, ElementRef, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Relatorio } from '../../model/relatorio';
import { Veiculo, Viagem } from '../../model/transporte';
import { CalendarioComponent, EventoCalendario, semanasDoMes } from '../../templates/calendario/calendario.component';
import { FolhaRelatorioComponent } from '../../templates/folha-relatorio/folha-relatorio.component';
import { agora, formatarPlaca, hoje } from '../../util/validacoes';
import { VeiculoService } from '../veiculo/veiculo.service';
import { ViagemService } from '../viagem/viagem.service';

// Máximo por página da API; bem acima da frota do município
const MAXIMO_VEICULOS = 100;

// Calendário do mês com as viagens e, abaixo, os carros da frota no dia escolhido
@Component({
  selector: 'app-agenda-transporte',
  imports: [CalendarioComponent, DatePipe, FolhaRelatorioComponent, FormsModule, NgFor, NgIf, RouterLink],
  templateUrl: './agenda-transporte.component.html',
})
export class AgendaTransporteComponent implements OnInit {
  private veiculoService = inject(VeiculoService);
  private viagemService = inject(ViagemService);
  private painelDia = viewChild<ElementRef<HTMLElement>>('painelDia');

  formatarPlaca = formatarPlaca;
  legenda = [...STATUS_VIAGEM.filter((s) => s.valor !== 'CANCELADA'),
    { valor: 'ATRASADA', descricao: 'Atrasada', classe: 'text-bg-danger' }];

  dia = hoje();
  veiculoId: number | null = null;

  veiculos: Veiculo[] = [];
  // Todas as viagens das semanas mostradas, sem as canceladas
  private viagens: Viagem[] = [];
  eventos: EventoCalendario[] = [];
  linhas: { veiculo: Veiculo; viagens: Viagem[] }[] = [];
  frotaIncompleta = false;
  folha: Relatorio | null = null;

  carregando = false;
  erro = '';
  private consulta?: Subscription;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.erro = '';
    // Não deixa os carros parecerem livres enquanto o mês carrega
    this.mostrar([], []);
    const semanas = semanasDoMes(this.dia);
    this.consulta = forkJoin({
      veiculos: this.veiculoService.listar(0, MAXIMO_VEICULOS, '', true),
      viagens: this.viagemService.listarPeriodo(semanas[0][0], semanas[semanas.length - 1][6]),
    }).subscribe({
      next: ({ veiculos, viagens }) => {
        this.mostrar(veiculos.content, viagens.filter((v) => v.status !== 'CANCELADA'));
        this.frotaIncompleta = veiculos.page.totalPages > 1;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.carregando = false;
      },
    });
  }

  escolherDia(dia: string): void {
    const outroMes = dia.substring(0, 7) !== this.dia.substring(0, 7);
    this.dia = dia;
    if (outroMes) {
      this.carregar();
    } else {
      this.montar();
      this.painelDia()?.nativeElement.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // Aplica o dia e o veículo escolhidos ao que já foi carregado
  montar(): void {
    const viagens = this.viagens.filter((v) => !this.veiculoId || v.veiculo.id === this.veiculoId);
    this.eventos = viagens.map((v) => ({
      id: v.id,
      inicio: v.saidaPrevista.substring(0, 10),
      fim: this.ultimoDia(v),
      texto: `${v.saidaPrevista.substring(11, 16)} ${v.veiculo.modelo}: ${v.destino}`,
      classe: this.atrasada(v) ? 'text-bg-danger' : this.status(v.status)?.classe ?? '',
    }));

    // Todos os carros ativos, mais algum inativado depois de ter viajado neste dia
    const doDia = viagens.filter((v) => v.saidaPrevista.substring(0, 10) <= this.dia && this.ultimoDia(v) >= this.dia);
    const veiculos = new Map(this.veiculos.map((v) => [v.id, v]));
    doDia.forEach((v) => veiculos.has(v.veiculo.id) || veiculos.set(v.veiculo.id, v.veiculo));
    this.linhas = [...veiculos.values()].filter((v) => !this.veiculoId || v.id === this.veiculoId)
      .map((veiculo) => ({ veiculo, viagens: doDia.filter((v) => v.veiculo.id === veiculo.id) }));
  }

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  atrasada(v: Viagem): boolean {
    return v.status === 'EM_ANDAMENTO' && v.retornoPrevisto.substring(0, 16) < agora();
  }

  // Viagem de mais de um dia mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(this.dia) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  totalViagens(): number {
    return this.linhas.reduce((soma, l) => soma + l.viagens.length, 0);
  }

  imprimirAgenda(): void {
    const viagens = this.linhas.flatMap((l) => l.viagens)
      .sort((a, b) => a.saidaPrevista.localeCompare(b.saidaPrevista));
    this.folha = {
      titulo: `Agenda de viagens de ${this.dia.split('-').reverse().join('/')}`,
      filtros: [],
      colunas: [
        { titulo: 'Saída', tipo: 'DATA_HORA' }, { titulo: 'Retorno previsto', tipo: 'DATA_HORA' },
        { titulo: 'Destino', tipo: 'TEXTO' }, { titulo: 'Veículo', tipo: 'TEXTO' },
        { titulo: 'Motorista', tipo: 'TEXTO' }, { titulo: 'Passageiros', tipo: 'NUMERO' },
        { titulo: 'Observação', tipo: 'TEXTO' },
      ],
      linhas: viagens.map((v) => [v.saidaPrevista, v.retornoPrevisto, v.destino,
        `${v.veiculo.modelo} ${formatarPlaca(v.veiculo.placa)}`, v.motorista.nome, v.passageiros, v.observacao]),
      totais: null,
    };
    window.scrollTo({ top: 0 });
  }

  imprimir(): void {
    window.print();
  }

  private mostrar(veiculos: Veiculo[], viagens: Viagem[]): void {
    // Durante a carga mantém a lista do filtro de veículos
    if (veiculos.length || !this.carregando) {
      this.veiculos = veiculos;
    }
    this.viagens = viagens;
    this.montar();
  }

  // A que atrasou e não voltou ocupa o carro até hoje
  private ultimoDia(v: Viagem): string {
    const previsto = v.retornoPrevisto.substring(0, 10);
    const dia = hoje();
    return v.status === 'EM_ANDAMENTO' && previsto < dia ? dia : previsto;
  }
}
