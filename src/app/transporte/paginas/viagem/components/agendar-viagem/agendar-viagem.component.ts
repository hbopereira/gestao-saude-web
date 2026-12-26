import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable, Subscription, tap } from 'rxjs';

import { Pagina } from '../../../../../model/pagina';
import { MotoristaResumo, NovaViagem, PedidoAmbulancia, PessoaViagem, VeiculoResumo, Viagem } from '../../../../model/transporte';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { formatarPlaca, inteiroPositivo, preenchido } from '../../../../../util/validacoes';
import { MotoristaService } from '../../../motorista/motorista.service';
import { VeiculoService } from '../../../veiculo/veiculo.service';
import { totalPessoas } from '../../util/lista-motorista';
import { Horario, Ocupacao, resumirOcupacao } from '../../util/ocupacao';
import { necessidades } from '../../util/pedido';
import { ViagemService } from '../../viagem.service';
import { NomePassageiroComponent } from '../nome-passageiro/nome-passageiro.component';
import { textoErro } from '../../../../../util/erros';

// Janela para agendar uma viagem ou alterar uma já agendada.
// Não fecha com Esc nem ao clicar fora, para não perder o que foi digitado
@Component({
  selector: 'app-agendar-viagem',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, NomePassageiroComponent],
  templateUrl: './agendar-viagem.component.html',
})
export class AgendarViagemComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private veiculoService = inject(VeiculoService);
  private motoristaService = inject(MotoristaService);
  private injector = inject(Injector);

  dia = input.required<string>();
  // Já escolhido, quando a janela é aberta pelo botão de um veículo
  veiculo = input<VeiculoResumo | null>(null);
  // Preenchida ao alterar
  viagem = input<Viagem | null>(null);
  // Transferência do hospital que esta viagem vai atender
  pedido = input<PedidoAmbulancia | null>(null);

  salva = output<Viagem>();
  fechada = output<void>();

  // Guarda os veículos vistos, para conferir a lotação do escolhido
  private veiculosVistos = new Map<number, VeiculoResumo>();
  buscarVeiculos = (texto: string, pagina: number): Observable<Pagina<VeiculoResumo>> =>
    this.veiculoService.listarResumos(pagina, 20, texto, true).pipe(
      tap((resposta) => resposta.content.forEach((v) => this.veiculosVistos.set(v.id!, v))));
  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listarResumos(pagina, 20, texto, true);
  rotuloVeiculo = (v: VeiculoResumo) => `${v.modelo} - ${formatarPlaca(v.placa)} (${v.tipo === 'AMBULANCIA' ? 'ambulância, ' : ''}${v.capacidade} lugares)`;
  necessidades = necessidades;
  rotuloMotorista = (m: { nome: string }) => m.nome;

  nova = {
    veiculoId: null as number | null, motoristaId: null as number | null, destino: '', saidaPrevista: '',
    retornoPrevisto: '', passageiros: null as number | null, observacao: '', pessoas: [] as PessoaViagem[],
  };
  veiculoConhecido: VeiculoResumo | null = null;
  motoristaConhecido: MotoristaResumo | null = null;
  // Ao alterar, espera os nomes: salvar sem eles apagaria a lista
  pronto = false;
  comObservacao = false;

  // Outras viagens abertas do veículo no dia da saída
  ocupacao: Ocupacao | null = null;
  private ocupacaoDe = '';
  private consultaOcupacao?: Subscription;

  salvando = false;
  erro = '';
  private janela = viewChild.required<ElementRef<HTMLElement>>('janela');

  ngOnInit(): void {
    afterNextRender(() => this.janela().nativeElement.focus(), { injector: this.injector });
    const v = this.viagem();
    if (v) {
      this.carregar(v);
      return;
    }
    this.nova.saidaPrevista = `${this.dia()}T07:00`;
    const pedido = this.pedido();
    if (pedido) {
      this.preencherPedido(pedido);
    }
    const veiculo = this.veiculo();
    if (veiculo) {
      this.escolherVeiculo(veiculo);
    }
    this.pronto = true;
    this.conferirOcupacao();
  }

  private preencherPedido(p: PedidoAmbulancia): void {
    // sv-SE dá a data como 2026-12-24 09:00, na hora local
    this.nova.saidaPrevista = p.previstaPara?.substring(0, 16)
      ?? new Date().toLocaleString('sv-SE').substring(0, 16).replace(' ', 'T');
    this.nova.destino = p.destino;
    this.nova.observacao = necessidades(p);
    this.comObservacao = !!this.nova.observacao;
    this.nova.pessoas = [{ nome: p.pacienteNome, localPartida: 'Hospital', destino: p.destino, acompanhante: p.acompanhante, pacienteId: p.pacienteId }];
  }

  faltaMaca(): boolean {
    const veiculo = this.veiculosVistos.get(this.nova.veiculoId ?? 0);
    return !!this.pedido()?.maca && !!veiculo && veiculo.tipo !== 'AMBULANCIA';
  }

  private carregar(v: Viagem): void {
    this.viagemService.listarPessoas(v.id).subscribe({
      next: (pessoas) => {
        this.motoristaConhecido = v.motorista;
        this.nova = {
          veiculoId: null, motoristaId: v.motorista.id, destino: v.destino,
          saidaPrevista: v.saidaPrevista.substring(0, 16), retornoPrevisto: v.retornoPrevisto.substring(0, 16),
          passageiros: v.passageiros, observacao: v.observacao ?? '', pessoas,
        };
        this.comObservacao = !!v.observacao;
        this.escolherVeiculo(v.veiculo);
        this.pronto = true;
        this.conferirOcupacao();
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  private escolherVeiculo(veiculo: VeiculoResumo): void {
    this.veiculosVistos.set(veiculo.id!, veiculo);
    this.veiculoConhecido = veiculo;
    this.nova.veiculoId = veiculo.id!;
  }

  // ----- Horários ocupados -----

  // Consulta quando muda o veículo ou o dia, não a cada mudança de hora
  conferirOcupacao(): void {
    const { veiculoId, saidaPrevista } = this.nova;
    const dia = saidaPrevista.substring(0, 10);
    const chave = `${veiculoId} ${dia}`;
    if (chave === this.ocupacaoDe) {
      return;
    }
    this.ocupacaoDe = chave;
    this.consultaOcupacao?.unsubscribe();
    this.ocupacao = null;
    // Enquanto o ano é digitado, a data passa por valores como 0202
    if (!veiculoId || dia < '2000') {
      return;
    }
    this.consultaOcupacao = this.viagemService.listar(0, 100, { inicio: dia, fim: dia, emAberto: true, veiculoId }).subscribe({
      next: (r) => (this.ocupacao = resumirOcupacao(r.content.filter((v) => v.id !== this.viagem()?.id))),
      // É só um aviso: ao salvar, a API confere o horário de novo
      error: () => (this.ocupacaoDe = ''),
    });
  }

  conflito(h: Horario): boolean {
    const n = this.nova;
    return !!h.viagem && !!n.retornoPrevisto && n.saidaPrevista < h.fim.substring(0, 16) && n.retornoPrevisto > h.inicio.substring(0, 16);
  }

  temConflito(): boolean {
    return !!this.ocupacao?.horarios.some((h) => this.conflito(h));
  }

  // Viagem de mais de um dia mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(this.nova.saidaPrevista.substring(0, 10)) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  // ----- Pessoas -----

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

  // ----- Salvar -----

  retornoInvalido(): boolean {
    const n = this.nova;
    return !!n.saidaPrevista && !!n.retornoPrevisto && n.retornoPrevisto <= n.saidaPrevista;
  }

  formValido(): boolean {
    const n = this.nova;
    return this.pronto && !!n.veiculoId && !!n.motoristaId && preenchido(n.destino) && !!n.saidaPrevista && !!n.retornoPrevisto
      && !this.retornoInvalido() && inteiroPositivo(this.total(), true) && !this.lotado() && !this.faltaMaca()
      && n.pessoas.every((p) => this.pessoaCompleta(p));
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    const n = this.nova;
    const dados: NovaViagem = {
      veiculoId: n.veiculoId!, motoristaId: n.motoristaId!, destino: n.destino.trim(),
      saidaPrevista: n.saidaPrevista, retornoPrevisto: n.retornoPrevisto, passageiros: this.total()!,
      observacao: n.observacao.trim() || null,
      pessoas: n.pessoas.map((p) => ({
        nome: p.nome.trim(), localPartida: p.localPartida.trim(), destino: p.destino.trim(), acompanhante: p.acompanhante,
        pacienteId: p.pacienteId,
      })),
      pedidoId: this.pedido()?.id,
    };
    const atual = this.viagem();
    const requisicao = atual ? this.viagemService.alterar(atual.id, dados) : this.viagemService.agendar(dados);
    requisicao.subscribe({
      next: (viagem) => this.salva.emit(viagem),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
