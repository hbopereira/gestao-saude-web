import { Component, DestroyRef, ElementRef, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, forkJoin, map, tap } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Relatorio } from '../../../model/relatorio';
import { PedidoAmbulancia, VeiculoResumo, Viagem } from '../../model/transporte';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { CalendarioComponent, EventoCalendario, semanasDoMes } from './components/calendario/calendario.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { REGISTROS_POR_PAGINA } from '../../../util/lista-paginada';
import { formatarPlaca, hoje } from '../../../util/validacoes';
import { acompanharHora } from './util/relogio';
import { VeiculoService } from '../veiculo/veiculo.service';
import { AdicionarPessoaComponent } from './components/adicionar-pessoa/adicionar-pessoa.component';
import { AgendarViagemComponent } from './components/agendar-viagem/agendar-viagem.component';
import { CancelarViagemComponent } from './components/cancelar-viagem/cancelar-viagem.component';
import { CorrigirHorariosComponent } from '../../templates/corrigir-horarios/corrigir-horarios.component';
import { atraso, diaNaAgenda } from '../viagem/util/ocupacao';
import { RegistrarViagemComponent } from './components/registrar-viagem/registrar-viagem.component';
import { listaMotorista } from '../viagem/util/lista-motorista';
import { ViagemService } from '../viagem/viagem.service';
import { AvisosMotoristaComponent } from './components/avisos-motorista/avisos-motorista.component';
import { PedidosHospitalComponent } from './components/pedidos-hospital/pedidos-hospital.component';
import { ViagensAtrasadasComponent } from './components/viagens-atrasadas/viagens-atrasadas.component';
import { ViagensDiaComponent } from './components/viagens-dia/viagens-dia.component';
import { LinhaAgenda, eventosDaAgenda, folhaDoDia, linhasDoDia, saiEm } from './util/agenda';
import { NomesPassageiros, Passageiro } from './util/nomes-passageiros';
import { textoErro } from '../../../util/erros';

// Tela única do transporte: o calendário do mês, os carros da frota no dia escolhido, uma página por vez,
// e as ações de cada viagem, em janelas sobre a própria agenda
@Component({
  selector: 'app-agenda-transporte',
  imports: [AdicionarPessoaComponent, AgendarViagemComponent, AvisosMotoristaComponent, BuscaSelectComponent, CalendarioComponent, CancelarViagemComponent, CorrigirHorariosComponent,
    DatePipe, FolhaRelatorioComponent, FormsModule, NgFor, NgIf, PaginacaoComponent, PedidosHospitalComponent, RegistrarViagemComponent, ViagensAtrasadasComponent, ViagensDiaComponent],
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

  buscarVeiculos = (texto: string, pagina: number) => this.veiculoService.listarResumos(pagina, 20, texto, true);
  rotuloVeiculo = (v: VeiculoResumo) => `${v.modelo} ${formatarPlaca(v.placa)}`;
  legenda = [...STATUS_VIAGEM.filter((s) => s.valor !== 'CANCELADA'),
    { valor: 'ATRASADA', descricao: 'Atrasada', classe: 'text-bg-danger' }];

  dia = hoje();
  veiculoId: number | null = null;
  // Para o filtro mostrar o nome quando é escolhido pela tela ou ao voltar da impressão
  veiculoConhecido: VeiculoResumo | null = null;

  // Carros ativos da página atual
  private veiculos: VeiculoResumo[] = [];
  pagina = 0;
  totalPaginas = 0;
  totalRegistros = 0;
  // Todas as viagens das semanas mostradas, sem as canceladas
  private viagens: Viagem[] = [];
  // Todas as do dia escolhido, inclusive as de carros de outra página
  private viagensDoDia: Viagem[] = [];
  eventos: EventoCalendario[] = [];
  linhas: LinhaAgenda[] = [];
  // Abertas que já deviam ter saído ou voltado, de qualquer dia até hoje
  private abertas: Viagem[] = [];
  atrasadas: Viagem[] = [];
  verAtrasadas = false;
  private passageiros = new NomesPassageiros((ids) => this.viagemService.listarPassageiros(ids));
  nomes = (v: Viagem) => this.passageiros.texto(v);
  folha: Relatorio | null = null;
  // Só a lista do motorista é assinada
  assinatura = '';

  // Janelas
  agendando: { veiculo: VeiculoResumo | null; viagem: Viagem | null; pedido?: PedidoAmbulancia } | null = null;
  registrando: Viagem | null = null;
  adicionando: Viagem | null = null;
  corrigindo: Viagem | null = null;
  cancelando: Viagem | null = null;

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
    this.veiculoService.buscarResumo(veiculoId).subscribe({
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
        viagens.filter((v) => antes.has(v.id) && antes.get(v.id) !== v.passageiros).forEach((v) => this.passageiros.esquecer(v.id));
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
    this.passageiros.limpar();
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
  private buscarPagina(): Observable<{ veiculos: VeiculoResumo[]; paginas: number; registros: number }> {
    return this.veiculoId
      ? this.veiculoService.buscarResumo(this.veiculoId).pipe(
        tap((v) => (this.veiculoConhecido = v)), map((v) => ({ veiculos: [v], paginas: 1, registros: 1 })))
      : this.veiculoService.listarResumos(this.pagina, REGISTROS_POR_PAGINA, '', true).pipe(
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
    this.eventos = eventosDaAgenda(viagens);
    this.viagensDoDia = viagens.filter((v) => diaNaAgenda(v) === this.dia);
    this.linhas = linhasDoDia(this.dia, this.veiculos, viagens, this.pagina === 0);
    if (!this.carregando) {
      this.passageiros.carregar(this.linhas.flatMap((l) => l.viagens.map((v) => v.id)));
    }
  }

  pessoaAdicionada({ viagem, pessoas }: { viagem: Viagem; pessoas: Passageiro[] }): void {
    this.passageiros.definir(viagem.id, pessoas);
    this.trocar(viagem);
  }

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

  viagemCancelada(viagem: Viagem): void {
    this.cancelando = null;
    this.trocar(viagem);
    this.toast.sucesso(`Viagem para ${viagem.destino} cancelada.`);
  }

  viagemSalva(viagem: Viagem): void {
    const alterada = !!this.agendando?.viagem;
    this.agendando = null;
    // Os nomes podem ter mudado
    this.passageiros.esquecer(viagem.id);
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
    const mudouDeDia = saiEm(viagem, volta) ? '' : ` A viagem agora aparece no dia da volta, ${volta.substring(8)}/${volta.substring(5, 7)}.`;
    this.toast.sucesso(viagem.status === 'EM_ANDAMENTO' ? `Saída para ${viagem.destino} registrada.${mudouDeDia}` : `Chegada de ${viagem.destino} registrada.`);
  }

  horariosCorrigidos(viagem: Viagem): void {
    this.corrigindo = null;
    this.trocar(viagem);
    this.avisos()?.carregar();
    this.toast.sucesso(`Viagem para ${viagem.destino} corrigida.`);
  }

  // O hospital desistiu do pedido, mas a viagem é de outro dia ou de outra página
  cancelarPorId(id: number): void {
    this.viagemService.buscarPorId(id).subscribe({
      next: (viagem) => (this.cancelando = viagem),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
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

  totalViagens(): number {
    return this.viagensDoDia.length;
  }

  imprimirAgenda(): void {
    this.assinatura = '';
    this.folha = folhaDoDia(this.dia, this.viagensDoDia);
    window.scrollTo({ top: 0 });
  }

  imprimir(): void {
    window.print();
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.erro = textoErro(e);
  }
}
