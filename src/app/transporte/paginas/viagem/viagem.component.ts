import { Component, HostListener, Injector, OnInit, afterNextRender, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, tap } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Pagina } from '../../../model/pagina';
import { Relatorio } from '../../../model/relatorio';
import { FiltroViagem, Motorista, NovaViagem, PessoaViagem, Veiculo, Viagem } from '../../model/transporte';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { agora, formatarPlaca, hoje, inteiroPositivo, preenchido } from '../../../util/validacoes';
import { acompanharHora } from '../../../util/relogio';
import { MotoristaService } from '../motorista/motorista.service';
import { VeiculoService } from '../veiculo/veiculo.service';
import { listaMotorista, totalPessoas } from './lista-motorista';
import { VeiculoOcupado, atraso, resumirPorVeiculo, saidaAtrasada } from './ocupacao';
import { ViagemService } from './viagem.service';

@Component({
  selector: 'app-viagem',
  imports: [BuscaSelectComponent, DatePipe, DecimalPipe, EstornoComponent, FolhaRelatorioComponent, FormsModule, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './viagem.component.html',
})
export class ViagemComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private veiculoService = inject(VeiculoService);
  private motoristaService = inject(MotoristaService);
  private rota = inject(ActivatedRoute);
  private injector = inject(Injector);

  // Guarda os veículos vistos, para conferir a lotação do escolhido
  private veiculosVistos = new Map<number, Veiculo>();
  buscarVeiculos = (texto: string, pagina: number): Observable<Pagina<Veiculo>> =>
    this.veiculoService.listar(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((v) => this.veiculosVistos.set(v.id!, v))));
  // No filtro entram também os inativos, que podem ter viagens antigas
  buscarTodosVeiculos = (texto: string, pagina: number) => this.veiculoService.listar(pagina, 20, texto);
  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listar(pagina, 20, texto, true);
  rotuloVeiculo = (v: Veiculo) => `${v.modelo} - ${formatarPlaca(v.placa)} (${v.capacidade} lugares)`;
  rotuloMotorista = (m: { nome: string }) => m.nome;
  formatarPlaca = formatarPlaca;

  // Folha para o motorista, no lugar da tela enquanto é impressa
  folha: Relatorio | null = null;

  nova = this.viagemVazia();
  editandoId: number | null = null;
  // Escolhidos pela tela (ao editar ou vindo da agenda), para o campo mostrar o nome
  veiculoConhecido: Veiculo | null = null;
  motoristaConhecido: Motorista | null = null;

  viagens: Viagem[] = [];
  filtro: FiltroViagem = { inicio: '', fim: '', emAberto: true, veiculoId: null };
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  private consulta?: Subscription;
  // Dia aberto pela agenda: de um veículo (Visualizar) ou de todos (Registrar saída ou chegada)
  visualizando: { veiculo: Veiculo | null; dia: string } | null = null;
  private viagensDoDia: Viagem[] = [];
  private consultaDoDia?: Subscription;
  ocupados: VeiculoOcupado[] = [];
  readonly maximoAvisos = 3;
  verTodosAvisos = false;
  // Id do veículo com os horários abertos no aviso
  verHorarios: number | null = null;

  carregando = false;
  salvando = false;
  mensagem = '';
  erro = '';

  // Janelas: saída ou chegada, e cancelamento
  registrando: { viagem: Viagem; momento: 'saida' | 'chegada'; quando: string; km: number | null } | null = null;
  cancelando: Viagem | null = null;
  salvandoJanela = false;
  erroJanela = '';

  constructor() {
    acompanharHora(() => this.resumir());
  }

  ngOnInit(): void {
    // Vindo da agenda: veículo e dia já escolhidos
    const parametros = this.rota.snapshot.queryParamMap;
    const veiculoId = Number(parametros.get('veiculo'));
    const dia = parametros.get('dia');
    if (dia) {
      // A agenda costuma estar rolada até a lista de veículos, e o aviso fica no topo
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (veiculoId && dia && parametros.has('visualizar')) {
      this.visualizar(veiculoId, dia);
      return;
    }
    if (dia && parametros.has('registrar')) {
      this.abrirDia(dia, null);
      return;
    }
    this.carregar();
    if (dia) {
      this.nova.saidaPrevista = `${dia}T07:00`;
    }
    if (veiculoId) {
      this.veiculoService.buscarPorId(veiculoId).subscribe({
        next: (veiculo) => this.escolherVeiculo(veiculo),
        error: (e: HttpErrorResponse) => (this.erro = this.textoErro(e)),
      });
    }
  }

  // Lista só as viagens abertas do veículo no dia, para o aviso dizer quando ele volta
  private visualizar(veiculoId: number, dia: string): void {
    this.carregando = true;
    this.veiculoService.buscarPorId(veiculoId).subscribe({
      next: (veiculo) => {
        this.escolherVeiculo(veiculo);
        this.abrirDia(dia, veiculo);
      },
      error: (e: HttpErrorResponse) => {
        this.carregar();
        this.erro = this.textoErro(e);
      },
    });
  }

  private abrirDia(dia: string, veiculo: Veiculo | null): void {
    this.visualizando = { veiculo, dia };
    this.filtro = { inicio: dia, fim: dia, emAberto: true, veiculoId: veiculo?.id ?? null };
    this.carregar();
  }

  // Se os filtros mudarem, a lista já não é a do dia aberto pela agenda
  private listaDoDia(): boolean {
    const { inicio, fim, emAberto } = this.filtro;
    const dia = this.visualizando?.dia;
    return !!dia && emAberto && inicio === dia && fim === dia;
  }

  // O aviso considera o dia inteiro, mesmo quando a lista tem mais de uma página
  private carregarAvisos(lista: Pagina<Viagem>): void {
    this.consultaDoDia?.unsubscribe();
    if (!this.listaDoDia() || lista.page.totalPages <= 1) {
      this.viagensDoDia = this.listaDoDia() ? lista.content : [];
      this.resumir();
      return;
    }
    const { inicio, fim, veiculoId } = this.filtro;
    this.consultaDoDia = this.viagemService.listarPeriodo(inicio, fim).subscribe({
      next: (viagens) => {
        this.viagensDoDia = viagens.filter((v) => !veiculoId || v.veiculo.id === veiculoId);
        this.resumir();
      },
      error: (e: HttpErrorResponse) => (this.erro = this.textoErro(e)),
    });
  }

  private resumir(): void {
    this.ocupados = resumirPorVeiculo(this.viagensDoDia);
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.viagemService.listar(this.pagina, this.tamanho, this.filtro).subscribe({
      next: (resposta) => {
        this.viagens = resposta.content;
        this.carregarAvisos(resposta);
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = this.textoErro(e);
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  // ----- Agendar e alterar -----

  // Já traz o destino da pessoa anterior, que costuma ser o mesmo
  adicionarPessoa(): void {
    const pessoas = this.nova.pessoas;
    const destino = pessoas.length ? pessoas[pessoas.length - 1].destino : this.nova.destino.trim();
    pessoas.push({ nome: '', localPartida: '', destino, acompanhante: false });
    // O campo só existe depois que a tela é redesenhada
    afterNextRender(() => document.getElementById(`nome${pessoas.length - 1}`)?.focus(), { injector: this.injector });
  }

  removerPessoa(indice: number): void {
    this.nova.pessoas.splice(indice, 1);
  }

  pessoaCompleta(p: PessoaViagem): boolean {
    return preenchido(p.nome) && preenchido(p.localPartida) && preenchido(p.destino);
  }

  // Instituições já digitadas nesta viagem, como sugestão para as próximas pessoas
  destinos(): string[] {
    return [...new Set(this.nova.pessoas.map((p) => p.destino.trim()).filter((d) => d))];
  }

  // Com nomes na lista, o total é calculado
  total(): number | null {
    return this.nova.pessoas.length ? totalPessoas(this.nova.pessoas) : this.nova.passageiros;
  }

  lugares(): number | null {
    return this.veiculosVistos.get(this.nova.veiculoId ?? 0)?.capacidade ?? null;
  }

  lotado(): boolean {
    const lugares = this.lugares();
    return lugares !== null && (this.total() ?? 0) > lugares;
  }

  retornoInvalido(): boolean {
    const n = this.nova;
    return !!n.saidaPrevista && !!n.retornoPrevisto && n.retornoPrevisto <= n.saidaPrevista;
  }

  formValido(): boolean {
    const n = this.nova;
    return !!n.veiculoId && !!n.motoristaId && preenchido(n.destino) && !!n.saidaPrevista && !!n.retornoPrevisto
      && !this.retornoInvalido() && inteiroPositivo(this.total(), true) && !this.lotado()
      && n.pessoas.every((p) => this.pessoaCompleta(p));
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.limparMensagens();
    const n = this.nova;
    const viagem: NovaViagem = {
      veiculoId: n.veiculoId!, motoristaId: n.motoristaId!, destino: n.destino.trim(),
      saidaPrevista: n.saidaPrevista, retornoPrevisto: n.retornoPrevisto, passageiros: this.total()!,
      observacao: n.observacao.trim() || null,
      pessoas: n.pessoas.map((p) => ({
        nome: p.nome.trim(), localPartida: p.localPartida.trim(), destino: p.destino.trim(), acompanhante: p.acompanhante,
      })),
    };
    const requisicao = this.editandoId !== null
      ? this.viagemService.alterar(this.editandoId, viagem)
      : this.viagemService.agendar(viagem);
    requisicao.subscribe({
      next: (v) => {
        this.mensagem = `Viagem para ${v.destino} ${this.editandoId !== null ? 'alterada' : 'agendada'}.`;
        this.salvando = false;
        this.novaViagemForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = this.textoErro(e);
        this.salvando = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }

  // Só abre com os nomes carregados: salvar sem eles apagaria a lista
  editar(v: Viagem): void {
    this.limparMensagens();
    this.viagemService.listarPessoas(v.id).subscribe({
      next: (pessoas) => this.preencherForm(v, pessoas),
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private preencherForm(v: Viagem, pessoas: PessoaViagem[]): void {
    this.editandoId = v.id;
    this.motoristaConhecido = v.motorista as Motorista;
    this.nova = {
      veiculoId: null, motoristaId: v.motorista.id, destino: v.destino,
      saidaPrevista: v.saidaPrevista.substring(0, 16), retornoPrevisto: v.retornoPrevisto.substring(0, 16),
      passageiros: v.passageiros, observacao: v.observacao ?? '', pessoas,
    };
    this.escolherVeiculo(v.veiculo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novaViagemForm(): void {
    this.editandoId = null;
    this.nova = this.viagemVazia();
  }

  abrirLista(v: Viagem): void {
    this.limparMensagens();
    this.viagemService.listarPessoas(v.id).subscribe({
      next: (pessoas) => {
        if (!pessoas.length) {
          this.erro = `A viagem para ${v.destino} ainda não tem os nomes das pessoas.`
            + (v.status === 'AGENDADA' ? ' Clique em Alterar para incluir.' : '');
        } else {
          this.folha = listaMotorista(v, pessoas);
        }
        window.scrollTo({ top: 0 });
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  imprimir(): void {
    window.print();
  }

  // ----- Saída, chegada e cancelamento -----

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  atraso = atraso;
  saidaAtrasada = saidaAtrasada;

  // Horário do dia aberto pela agenda; em outro dia, mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(this.visualizando!.dia) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  // A saída só pode ser registrada a partir do dia marcado
  chegouODia(v: Viagem): boolean {
    return v.saidaPrevista.substring(0, 10) <= hoje();
  }

  saidaAntesDoDia(): boolean {
    const r = this.registrando!;
    return r.momento === 'saida' && !!r.quando && r.quando.substring(0, 10) < r.viagem.saidaPrevista.substring(0, 10);
  }

  kmRodados(v: Viagem): number | null {
    return v.kmSaida === null || v.kmRetorno === null ? null : v.kmRetorno - v.kmSaida;
  }

  abrirRegistro(viagem: Viagem, momento: 'saida' | 'chegada'): void {
    this.limparMensagens();
    this.registrando = { viagem, momento, quando: agora(), km: null };
  }

  registroValido(): boolean {
    const r = this.registrando!;
    return !!r.quando && !this.saidaAntesDoDia() && (r.km === null || inteiroPositivo(r.km, true)) && !this.salvandoJanela;
  }

  confirmarRegistro(): void {
    if (!this.registroValido()) {
      return;
    }
    const { viagem, momento, quando, km } = this.registrando!;
    this.concluirJanela(this.viagemService.registrar(viagem.id, momento, quando, km),
      momento === 'saida' ? `Saída para ${viagem.destino} registrada.` : `Chegada de ${viagem.destino} registrada.`);
  }

  abrirCancelamento(viagem: Viagem): void {
    this.limparMensagens();
    this.cancelando = viagem;
  }

  confirmarCancelamento(motivo: string): void {
    this.concluirJanela(this.viagemService.cancelar(this.cancelando!.id, motivo),
      `Viagem para ${this.cancelando!.destino} cancelada.`);
  }

  @HostListener('document:keydown.escape')
  fecharRegistro(): void {
    if (!this.salvandoJanela) {
      this.registrando = null;
    }
  }

  private concluirJanela(requisicao: Observable<Viagem>, mensagem: string): void {
    this.salvandoJanela = true;
    this.erroJanela = '';
    requisicao.subscribe({
      next: (viagem) => {
        // A viagem que estava no formulário não pode mais ser alterada
        if (this.editandoId === viagem.id) {
          this.novaViagemForm();
        }
        this.mensagem = mensagem;
        this.salvandoJanela = false;
        this.registrando = null;
        this.cancelando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroJanela = this.textoErro(e);
        this.salvandoJanela = false;
      },
    });
  }

  private escolherVeiculo(veiculo: Veiculo): void {
    this.veiculosVistos.set(veiculo.id!, veiculo);
    this.veiculoConhecido = veiculo;
    this.nova.veiculoId = veiculo.id!;
  }

  private viagemVazia() {
    return {
      veiculoId: null as number | null, motoristaId: null as number | null, destino: '', saidaPrevista: '',
      retornoPrevisto: '', passageiros: null as number | null, observacao: '', pessoas: [] as PessoaViagem[],
    };
  }

  private limparMensagens(): void {
    this.mensagem = '';
    this.erro = '';
    this.erroJanela = '';
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.erro = this.textoErro(e);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
