import { Component, ElementRef, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, Subscription, map } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Relatorio } from '../../../model/relatorio';
import { Veiculo, Viagem } from '../../model/transporte';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { CalendarioComponent, EventoCalendario, semanasDoMes } from '../../../templates/calendario/calendario.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { formatarPlaca, hoje } from '../../../util/validacoes';
import { acompanharHora } from '../../../util/relogio';
import { VeiculoService } from '../veiculo/veiculo.service';
import { AdicionarPessoaComponent } from '../viagem/adicionar-pessoa.component';
import { Ocupacao, atraso, resumirOcupacao, saidaAtrasada } from '../viagem/ocupacao';
import { totalPessoas } from '../viagem/lista-motorista';
import { ViagemService } from '../viagem/viagem.service';

type Passageiro = { nome: string; acompanhante: boolean };

// Calendário do mês com as viagens e, abaixo, os carros da frota no dia escolhido, uma página por vez
@Component({
  selector: 'app-agenda-transporte',
  imports: [AdicionarPessoaComponent, BuscaSelectComponent, CalendarioComponent, DatePipe, FolhaRelatorioComponent, FormsModule,
    NgFor, NgIf, PaginacaoComponent, RouterLink],
  templateUrl: './agenda-transporte.component.html',
  // Lado a lado, o calendário continua à vista enquanto a lista de veículos rola
  styles: `
    @media (min-width: 1200px) {
      .calendario-fixo {
        position: sticky;
        top: 1rem;
      }
    }
  `,
})
export class AgendaTransporteComponent implements OnInit {
  private veiculoService = inject(VeiculoService);
  private viagemService = inject(ViagemService);
  private painelDia = viewChild<ElementRef<HTMLElement>>('painelDia');

  formatarPlaca = formatarPlaca;
  buscarVeiculos = (texto: string, pagina: number) => this.veiculoService.listar(pagina, 20, texto, true);
  rotuloVeiculo = (v: Veiculo) => `${v.modelo} ${formatarPlaca(v.placa)}`;
  legenda = [...STATUS_VIAGEM.filter((s) => s.valor !== 'CANCELADA'),
    { valor: 'ATRASADA', descricao: 'Atrasada', classe: 'text-bg-danger' }];

  dia = hoje();
  veiculoId: number | null = null;

  // Carros ativos da página atual
  private veiculos: Veiculo[] = [];
  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  // Todas as viagens das semanas mostradas, sem as canceladas
  private viagens: Viagem[] = [];
  // Todas as do dia escolhido, inclusive as de carros de outra página
  private viagensDoDia: Viagem[] = [];
  eventos: EventoCalendario[] = [];
  linhas: { veiculo: Veiculo; viagens: Viagem[]; agendadas: Viagem[]; ocupacao: Ocupacao | null }[] = [];
  // Nomes já buscados, por viagem: só das que apareceram na tabela
  private passageiros = new Map<number, Passageiro[]>();
  private buscandoPassageiros = new Set<number>();
  erroPassageiros = false;
  // Viagens do veículo que está com a janela de adicionar pessoa aberta
  adicionando: Viagem[] | null = null;
  folha: Relatorio | null = null;

  private carregandoViagens = false;
  private carregandoVeiculos = false;
  erro = '';
  private consultaViagens?: Subscription;
  private consultaVeiculos?: Subscription;

  get carregando(): boolean {
    return this.carregandoViagens || this.carregandoVeiculos;
  }

  constructor() {
    acompanharHora(() => this.montar());
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = '';
    this.carregarViagens();
    this.irParaPagina(this.pagina);
  }

  private carregarViagens(): void {
    this.consultaViagens?.unsubscribe();
    this.carregandoViagens = true;
    this.viagens = [];
    this.passageiros.clear();
    this.montar();
    const semanas = semanasDoMes(this.dia);
    this.consultaViagens = this.viagemService.listarPeriodo(semanas[0][0], semanas[semanas.length - 1][6]).subscribe({
      next: (viagens) => {
        this.viagens = viagens.filter((v) => v.status !== 'CANCELADA');
        this.carregandoViagens = false;
        this.montar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregandoViagens = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.consultaVeiculos?.unsubscribe();
    this.pagina = pagina;
    this.carregandoVeiculos = true;
    this.consultaVeiculos = this.buscarPagina().subscribe({
      next: ({ veiculos, paginas, registros }) => {
        this.veiculos = veiculos;
        this.totalPaginas = paginas;
        this.totalRegistros = registros;
        this.carregandoVeiculos = false;
        this.montar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregandoVeiculos = false;
      },
    });
  }

  // Com um veículo escolhido no filtro, a tabela mostra só ele
  private buscarPagina(): Observable<{ veiculos: Veiculo[]; paginas: number; registros: number }> {
    return this.veiculoId
      ? this.veiculoService.buscarPorId(this.veiculoId).pipe(map((v) => ({ veiculos: [v], paginas: 1, registros: 1 })))
      : this.veiculoService.listar(this.pagina, this.tamanho, '', true).pipe(
        map((r) => ({ veiculos: r.content, paginas: r.page.totalPages, registros: r.page.totalElements })));
  }

  filtrarVeiculo(): void {
    this.montar();
    this.irParaPagina(0);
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
      classe: atraso(v) ? 'text-bg-danger' : this.status(v.status)?.classe ?? '',
    }));

    // Os carros da página, mais, na primeira, algum inativado depois de ter viajado neste dia
    const doDia = viagens.filter((v) => v.saidaPrevista.substring(0, 10) <= this.dia && this.ultimoDia(v) >= this.dia);
    this.viagensDoDia = doDia;
    const veiculos = new Map(this.veiculos.map((v) => [v.id, v]));
    if (this.pagina === 0) {
      doDia.filter((v) => !v.veiculo.ativo && !veiculos.has(v.veiculo.id)).forEach((v) => veiculos.set(v.veiculo.id, v.veiculo));
    }
    this.linhas = [...veiculos.values()]
      .map((veiculo) => {
        const viagens = doDia.filter((v) => v.veiculo.id === veiculo.id);
        return { veiculo, viagens, agendadas: viagens.filter((v) => v.status === 'AGENDADA'), ocupacao: resumirOcupacao(viagens) };
      });
    this.carregarPassageiros();
  }

  // ----- Pessoas -----

  // Se falhar, tenta de novo na próxima atualização da hora
  private carregarPassageiros(): void {
    const faltam = this.linhas.flatMap((l) => l.viagens.map((v) => v.id))
      .filter((id) => !this.passageiros.has(id) && !this.buscandoPassageiros.has(id));
    if (this.carregando || !faltam.length) {
      return;
    }
    faltam.forEach((id) => this.buscandoPassageiros.add(id));
    this.viagemService.listarPassageiros(faltam).subscribe({
      next: (pessoas) => {
        this.erroPassageiros = false;
        for (const id of faltam) {
          this.buscandoPassageiros.delete(id);
          // Quem foi incluído durante a consulta já está na lista mais nova
          if (!this.passageiros.has(id)) {
            this.passageiros.set(id, pessoas.filter((p) => p.viagemId === id));
          }
        }
      },
      error: () => {
        this.erroPassageiros = true;
        faltam.forEach((id) => this.buscandoPassageiros.delete(id));
      },
    });
  }

  nomes(v: Viagem): string {
    const pessoas = this.passageiros.get(v.id);
    if (!pessoas) {
      return this.erroPassageiros ? 'não foi possível carregar os nomes' : 'carregando...';
    }
    if (!pessoas.length) {
      return 'nomes não informados';
    }
    const semNome = v.passageiros - totalPessoas(pessoas);
    return pessoas.map((p) => p.nome + (p.acompanhante ? ' (com acompanhante)' : '')).join(', ')
      + (semNome > 0 ? ` e mais ${semNome} sem nome` : '');
  }

  pessoaAdicionada({ viagem, pessoas }: { viagem: Viagem; pessoas: Passageiro[] }): void {
    this.passageiros.set(viagem.id, pessoas);
    const trocar = (v: Viagem) => (v.id === viagem.id ? viagem : v);
    this.viagens = this.viagens.map(trocar);
    this.adicionando = this.adicionando?.map(trocar) ?? null;
    this.montar();
  }

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  atraso = atraso;
  saidaAtrasada = saidaAtrasada;

  // Viagem de mais de um dia mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(this.dia) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  totalViagens(): number {
    return this.viagensDoDia.length;
  }

  imprimirAgenda(): void {
    const viagens = [...this.viagensDoDia]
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

  private mostrarErro(e: HttpErrorResponse): void {
    this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }

  // A que atrasou e não voltou ocupa o carro até hoje
  private ultimoDia(v: Viagem): string {
    const previsto = v.retornoPrevisto.substring(0, 10);
    const dia = hoje();
    return v.status === 'EM_ANDAMENTO' && previsto < dia ? dia : previsto;
  }
}
