import { Component, DestroyRef, ElementRef, HostListener, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subscription, forkJoin, map, tap } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Relatorio } from '../../../model/relatorio';
import { PedidoAmbulancia, Veiculo, Viagem } from '../../model/transporte';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { CalendarioComponent, EventoCalendario, semanasDoMes } from '../../../templates/calendario/calendario.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { formatarPlaca, hoje } from '../../../util/validacoes';
import { acompanharHora } from '../../../util/relogio';
import { VeiculoService } from '../veiculo/veiculo.service';
import { AdicionarPessoaComponent } from '../viagem/components/adicionar-pessoa/adicionar-pessoa.component';
import { AgendarViagemComponent } from '../viagem/components/agendar-viagem/agendar-viagem.component';
import { CorrigirHorariosComponent } from '../viagem/components/corrigir-horarios/corrigir-horarios.component';
import { Ocupacao, atraso, diaNaAgenda, resumirOcupacao, saidaAtrasada } from '../viagem/util/ocupacao';
import { RegistrarViagemComponent } from '../viagem/components/registrar-viagem/registrar-viagem.component';
import { listaMotorista, totalPessoas } from '../viagem/util/lista-motorista';
import { ViagemService } from '../viagem/viagem.service';
import { AvisosMotoristaComponent } from './components/avisos-motorista/avisos-motorista.component';
import { PedidosHospitalComponent } from './components/pedidos-hospital/pedidos-hospital.component';
import { textoErro } from '../../../util/erros';

type Passageiro = { nome: string; acompanhante: boolean };

// Tela única do transporte: o calendário do mês, os carros da frota no dia escolhido, uma página por vez,
// e as ações de cada viagem, em janelas sobre a própria agenda
@Component({
  selector: 'app-agenda-transporte',
  imports: [AdicionarPessoaComponent, AgendarViagemComponent, AvisosMotoristaComponent, BuscaSelectComponent, CalendarioComponent, CorrigirHorariosComponent, DatePipe, EstornoComponent,
    FolhaRelatorioComponent, FormsModule, NgFor, NgIf, PaginacaoComponent, PedidosHospitalComponent, RegistrarViagemComponent, RouterLink],
  templateUrl: './agenda-transporte.component.html',
})
export class AgendaTransporteComponent implements OnInit {
  private veiculoService = inject(VeiculoService);
  private viagemService = inject(ViagemService);
  private rota = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private pedidos = viewChild(PedidosHospitalComponent);
  private avisos = viewChild(AvisosMotoristaComponent);
  private painelDia = viewChild<ElementRef<HTMLElement>>('painelDia');

  formatarPlaca = formatarPlaca;
  buscarVeiculos = (texto: string, pagina: number) => this.veiculoService.listar(pagina, 20, texto, true);
  rotuloVeiculo = (v: Veiculo) => `${v.modelo} ${formatarPlaca(v.placa)}`;
  legenda = [...STATUS_VIAGEM.filter((s) => s.valor !== 'CANCELADA'),
    { valor: 'ATRASADA', descricao: 'Atrasada', classe: 'text-bg-danger' }];

  dia = hoje();
  veiculoId: number | null = null;
  // Para o filtro mostrar o nome quando é escolhido pela tela ou ao voltar da impressão
  veiculoConhecido: Veiculo | null = null;

  // Carros ativos da página atual
  private veiculos: Veiculo[] = [];
  pagina = 0;
  tamanho = 5;
  totalPaginas = 0;
  totalRegistros = 0;
  // Todas as viagens das semanas mostradas, sem as canceladas
  private viagens: Viagem[] = [];
  // Todas as do dia escolhido, inclusive as de carros de outra página
  private viagensDoDia: Viagem[] = [];
  eventos: EventoCalendario[] = [];
  linhas: { veiculo: Veiculo; viagens: Viagem[]; ocupacao: Ocupacao | null; deOutroDia: Viagem | null }[] = [];
  // Abertas que já deviam ter saído ou voltado, de qualquer dia até hoje
  private abertas: Viagem[] = [];
  atrasadas: Viagem[] = [];
  verAtrasadas = false;
  // Nomes já buscados, por viagem: só das que apareceram na tabela
  private passageiros = new Map<number, Passageiro[]>();
  private buscandoPassageiros = new Set<number>();
  erroPassageiros = false;
  folha: Relatorio | null = null;
  // Só a lista do motorista é assinada
  assinatura = '';

  // Janelas
  agendando: { veiculo: Veiculo | null; viagem: Viagem | null; pedido?: PedidoAmbulancia } | null = null;
  registrando: Viagem | null = null;
  // Chegando ao destino
  chegando: Viagem | null = null;
  adicionando: Viagem | null = null;
  corrigindo: Viagem | null = null;
  cancelando: Viagem | null = null;
  salvandoCancelamento = false;
  erroCancelamento = '';
  // Id da viagem com o menu Mais aberto
  maisDe: number | null = null;

  carregandoViagens = false;
  private carregandoVeiculos = false;
  erro = '';
  private consultaViagens?: Subscription;
  private consultaVeiculos?: Subscription;
  private consultaAbertas?: Subscription;
  private atualizacao?: Subscription;

  get carregando(): boolean {
    return this.carregandoViagens || this.carregandoVeiculos;
  }

  constructor() {
    acompanharHora(() => {
      this.montar();
      this.atualizar();
    });
    inject(DestroyRef).onDestroy(() => this.atualizacao?.unsubscribe());
  }

  ngOnInit(): void {
    // Vindo do histórico: abre no dia e no veículo da viagem
    const parametros = this.rota.snapshot.queryParamMap;
    const dia = parametros.get('dia');
    if (dia && /^\d{4}-\d{2}-\d{2}$/.test(dia)) {
      this.dia = dia;
    }
    const veiculoId = Number(parametros.get('veiculo'));
    if (!veiculoId) {
      this.carregar();
      return;
    }
    this.veiculoService.buscarPorId(veiculoId).subscribe({
      next: (veiculo) => {
        this.veiculoConhecido = veiculo;
        this.veiculoId = veiculoId;
        this.carregar();
      },
      error: () => this.carregar(),
    });
  }

  carregar(): void {
    this.erro = '';
    this.carregarViagens();
    this.carregarAbertas();
    this.irParaPagina(this.pagina);
  }

  // Traz o que o motorista ou outra pessoa registrou, sem piscar a tela. Se falhar, tenta na próxima vez
  private atualizar(): void {
    if (document.hidden || this.carregando || this.erro) {
      return;
    }
    this.atualizacao?.unsubscribe();
    this.atualizacao = forkJoin([this.buscarViagens(), this.buscarAbertas()]).subscribe({
      next: ([viagens, abertas]) => {
        // Mudou o total de pessoas: os nomes também mudaram
        const antes = new Map(this.viagens.map((v) => [v.id, v.passageiros]));
        viagens.filter((v) => antes.has(v.id) && antes.get(v.id) !== v.passageiros).forEach((v) => this.passageiros.delete(v.id));
        this.viagens = viagens;
        this.abertas = abertas;
        this.montar();
      },
      error: () => undefined,
    });
  }

  private buscarAbertas(): Observable<Viagem[]> {
    return this.viagemService.listar(0, 100, { inicio: '', fim: hoje(), emAberto: true, veiculoId: null }).pipe(map((r) => r.content));
  }

  private buscarViagens(): Observable<Viagem[]> {
    const semanas = semanasDoMes(this.dia);
    return this.viagemService.listarPeriodo(semanas[0][0], semanas[semanas.length - 1][6]).pipe(
      map((viagens) => viagens.filter((v) => v.status !== 'CANCELADA')));
  }

  // As de outros dias não aparecem no dia escolhido, e ficariam esquecidas
  private carregarAbertas(): void {
    this.consultaAbertas?.unsubscribe();
    this.consultaAbertas = this.buscarAbertas().subscribe({
      next: (abertas) => {
        this.abertas = abertas;
        this.montarAtrasadas();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private montarAtrasadas(): void {
    this.atrasadas = this.abertas.filter((v) => atraso(v));
  }

  private carregarViagens(): void {
    this.consultaViagens?.unsubscribe();
    this.atualizacao?.unsubscribe();
    this.carregandoViagens = true;
    this.viagens = [];
    this.passageiros.clear();
    this.montar();
    this.consultaViagens = this.buscarViagens().subscribe({
      next: (viagens) => {
        this.viagens = viagens;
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
      ? this.veiculoService.buscarPorId(this.veiculoId).pipe(
        tap((v) => (this.veiculoConhecido = v)), map((v) => ({ veiculos: [v], paginas: 1, registros: 1 })))
      : this.veiculoService.listar(this.pagina, this.tamanho, '', true).pipe(
        map((r) => ({ veiculos: r.content, paginas: r.page.totalPages, registros: r.page.totalElements })));
  }

  filtrarVeiculo(): void {
    // Ao mudar de página a lista atual espera a próxima; aqui ela já não vale
    this.veiculos = [];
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
    this.montarAtrasadas();
    const viagens = this.viagens.filter((v) => !this.veiculoId || v.veiculo.id === this.veiculoId);
    this.eventos = viagens.map((v) => ({
      id: v.id,
      inicio: diaNaAgenda(v),
      fim: diaNaAgenda(v),
      texto: `${this.saiEm(v, diaNaAgenda(v)) ? v.saidaPrevista.substring(11, 16) : 'Volta ' + v.retornoPrevisto.substring(11, 16)} ${v.veiculo.modelo}: ${v.destino}`,
      classe: atraso(v) ? 'text-bg-danger' : this.status(v.status)?.classe ?? '',
    }));

    // Os carros da página, mais, na primeira, algum inativado depois de ter viajado neste dia
    const doDia = viagens.filter((v) => diaNaAgenda(v) === this.dia);
    // Ocupam o carro neste dia, mas aparecem em outro: não entram na lista, e ele não pode parecer livre
    const deOutroDia = viagens.filter((v) => (v.status === 'AGENDADA' || v.status === 'EM_ANDAMENTO') && diaNaAgenda(v) !== this.dia
      && v.saidaPrevista.substring(0, 10) <= this.dia && this.ultimoDia(v) >= this.dia);
    this.viagensDoDia = doDia;
    const veiculos = new Map(this.veiculos.map((v) => [v.id, v]));
    if (this.pagina === 0) {
      doDia.filter((v) => !v.veiculo.ativo && !veiculos.has(v.veiculo.id)).forEach((v) => veiculos.set(v.veiculo.id, v.veiculo));
    }
    this.linhas = [...veiculos.values()]
      .map((veiculo) => {
        const viagens = doDia.filter((v) => v.veiculo.id === veiculo.id);
        const outras = deOutroDia.filter((v) => v.veiculo.id === veiculo.id);
        return { veiculo, viagens, ocupacao: resumirOcupacao([...outras, ...viagens]), deOutroDia: outras[0] ?? null };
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
    this.trocar(viagem);
  }

  // ----- Ações -----

  // Aplica a mudança ao que já foi carregado, sem consultar o mês de novo
  private trocar(viagem: Viagem): void {
    // A consulta em andamento traria a viagem como estava antes
    this.atualizacao?.unsubscribe();
    // Agendar ou cancelar pode resolver ou reabrir um pedido do hospital
    this.pedidos()?.carregar();
    const outras = (lista: Viagem[]) => lista.filter((v) => v.id !== viagem.id);
    const ordem = (a: Viagem, b: Viagem) => a.saidaPrevista.localeCompare(b.saidaPrevista) || a.id - b.id;
    this.viagens = [...outras(this.viagens), ...(viagem.status === 'CANCELADA' ? [] : [viagem])].sort(ordem);
    this.abertas = [...outras(this.abertas), viagem].sort(ordem);
    this.montar();
  }

  viagemSalva(viagem: Viagem): void {
    const alterada = !!this.agendando?.viagem;
    this.agendando = null;
    // Os nomes podem ter mudado
    this.passageiros.delete(viagem.id);
    this.trocar(viagem);
    // Leva ao dia da viagem, se não for o que está aberto
    const dia = viagem.saidaPrevista.substring(0, 10);
    if (dia !== this.dia) {
      this.escolherDia(dia);
    }
    this.toast.sucesso(`Viagem para ${viagem.destino} ${alterada ? 'alterada' : 'agendada'}.`);
  }

  viagemRegistrada(viagem: Viagem): void {
    this.registrando = null;
    this.trocar(viagem);
    const volta = diaNaAgenda(viagem);
    const mudouDeDia = this.saiEm(viagem, volta) ? '' : ` A viagem agora aparece no dia da volta, ${volta.substring(8)}/${volta.substring(5, 7)}.`;
    this.toast.sucesso(viagem.status === 'EM_ANDAMENTO' ? `Saída para ${viagem.destino} registrada.${mudouDeDia}` : `Chegada de ${viagem.destino} registrada.`);
  }

  chegouAoDestino(viagem: Viagem): void {
    this.chegando = null;
    this.trocar(viagem);
    this.toast.sucesso(`Chegada em ${viagem.destino} registrada.${viagem.pedidoHospital ? ' O hospital já vê o horário.' : ''}`);
  }

  horariosCorrigidos(viagem: Viagem): void {
    this.corrigindo = null;
    this.trocar(viagem);
    this.avisos()?.carregar();
    this.toast.sucesso(`Horários da viagem para ${viagem.destino} corrigidos.`);
  }

  porId(_: number, v: Viagem): number {
    return v.id;
  }

  porVeiculo(_: number, l: { veiculo: Veiculo }): number {
    return l.veiculo.id!;
  }

  // O hospital desistiu do pedido, mas a viagem é de outro dia ou de outra página
  cancelarPorId(id: number): void {
    this.viagemService.buscarPorId(id).subscribe({
      next: (viagem) => this.abrirCancelamento(viagem),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  abrirCancelamento(viagem: Viagem): void {
    this.erroCancelamento = '';
    this.cancelando = viagem;
  }

  cancelar(motivo: string): void {
    this.salvandoCancelamento = true;
    this.erroCancelamento = '';
    this.viagemService.cancelar(this.cancelando!.id, motivo).subscribe({
      next: (viagem) => {
        this.salvandoCancelamento = false;
        this.cancelando = null;
        this.trocar(viagem);
        this.toast.sucesso(`Viagem para ${viagem.destino} cancelada.`);
      },
      error: (e: HttpErrorResponse) => {
        this.erroCancelamento = textoErro(e);
        this.salvandoCancelamento = false;
      },
    });
  }

  abrirLista(v: Viagem): void {
    this.viagemService.listarPessoas(v.id).subscribe({
      next: (pessoas) => {
        if (!pessoas.length) {
          this.toast.erro(`A viagem para ${v.destino} ainda não tem os nomes das pessoas.`);
          return;
        }
        this.assinatura = 'Assinatura do motorista';
        this.folha = listaMotorista(v, pessoas);
        window.scrollTo({ top: 0 });
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  // Mostra só o veículo da viagem, no dia dela, com todas as ações
  mostrarNaAgenda(v: Viagem): void {
    this.veiculoConhecido = v.veiculo;
    this.veiculoId = v.veiculo.id!;
    this.escolherDia(diaNaAgenda(v));
    this.filtrarVeiculo();
  }

  // A saída só pode ser registrada a partir do dia marcado
  chegouODia(v: Viagem): boolean {
    return v.saidaPrevista.substring(0, 10) <= hoje();
  }

  // O clique no próprio botão Mais não chega aqui
  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  fecharMais(): void {
    this.maisDe = null;
  }

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  atraso = atraso;
  diaNaAgenda = diaNaAgenda;
  saidaAtrasada = saidaAtrasada;

  saiEm(v: Viagem, dia: string): boolean {
    return v.saidaPrevista.startsWith(dia);
  }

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
    this.assinatura = '';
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
    this.erro = textoErro(e);
  }

  // A que atrasou e não voltou ocupa o carro até hoje
  private ultimoDia(v: Viagem): string {
    const previsto = v.retornoPrevisto.substring(0, 10);
    const dia = hoje();
    return v.status === 'EM_ANDAMENTO' && previsto < dia ? dia : previsto;
  }
}
