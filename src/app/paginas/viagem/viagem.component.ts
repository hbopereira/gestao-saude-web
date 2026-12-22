import { Component, HostListener, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, tap } from 'rxjs';

import { STATUS_VIAGEM } from '../../constantes/transporte';
import { Pagina } from '../../model/pagina';
import { FiltroViagem, Motorista, NovaViagem, Veiculo, Viagem } from '../../model/transporte';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { agora, formatarPlaca, inteiroPositivo, preenchido } from '../../util/validacoes';
import { MotoristaService } from '../motorista/motorista.service';
import { VeiculoService } from '../veiculo/veiculo.service';
import { ViagemService } from './viagem.service';

@Component({
  selector: 'app-viagem',
  imports: [BuscaSelectComponent, DatePipe, DecimalPipe, EstornoComponent, FormsModule, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './viagem.component.html',
})
export class ViagemComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private veiculoService = inject(VeiculoService);
  private motoristaService = inject(MotoristaService);
  private rota = inject(ActivatedRoute);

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

  carregando = false;
  salvando = false;
  mensagem = '';
  erro = '';

  // Janelas: saída ou chegada, e cancelamento
  registrando: { viagem: Viagem; momento: 'saida' | 'chegada'; quando: string; km: number | null } | null = null;
  cancelando: Viagem | null = null;
  salvandoJanela = false;
  erroJanela = '';

  ngOnInit(): void {
    this.carregar();
    // Vindo da agenda: veículo e dia já escolhidos
    const parametros = this.rota.snapshot.queryParamMap;
    const veiculoId = Number(parametros.get('veiculo'));
    const dia = parametros.get('dia');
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

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.viagemService.listar(this.pagina, this.tamanho, this.filtro).subscribe({
      next: (resposta) => {
        this.viagens = resposta.content;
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

  lugares(): number | null {
    return this.veiculosVistos.get(this.nova.veiculoId ?? 0)?.capacidade ?? null;
  }

  lotado(): boolean {
    const lugares = this.lugares();
    return lugares !== null && (this.nova.passageiros ?? 0) > lugares;
  }

  retornoInvalido(): boolean {
    const n = this.nova;
    return !!n.saidaPrevista && !!n.retornoPrevisto && n.retornoPrevisto <= n.saidaPrevista;
  }

  formValido(): boolean {
    const n = this.nova;
    return !!n.veiculoId && !!n.motoristaId && preenchido(n.destino) && !!n.saidaPrevista && !!n.retornoPrevisto
      && !this.retornoInvalido() && inteiroPositivo(n.passageiros, true) && !this.lotado();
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
      saidaPrevista: n.saidaPrevista, retornoPrevisto: n.retornoPrevisto, passageiros: n.passageiros!,
      observacao: n.observacao.trim() || null,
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

  editar(v: Viagem): void {
    this.limparMensagens();
    this.editandoId = v.id;
    this.motoristaConhecido = v.motorista as Motorista;
    this.nova = {
      veiculoId: null, motoristaId: v.motorista.id, destino: v.destino,
      saidaPrevista: v.saidaPrevista.substring(0, 16), retornoPrevisto: v.retornoPrevisto.substring(0, 16),
      passageiros: v.passageiros, observacao: v.observacao ?? '',
    };
    this.escolherVeiculo(v.veiculo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novaViagemForm(): void {
    this.editandoId = null;
    this.nova = this.viagemVazia();
  }

  // ----- Saída, chegada e cancelamento -----

  status(valor: string) {
    return STATUS_VIAGEM.find((s) => s.valor === valor);
  }

  atrasada(v: Viagem): boolean {
    return v.status === 'EM_ANDAMENTO' && v.retornoPrevisto.substring(0, 16) < agora();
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
    return !!r.quando && (r.km === null || inteiroPositivo(r.km, true)) && !this.salvandoJanela;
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
      retornoPrevisto: '', passageiros: null as number | null, observacao: '',
    };
  }

  private limparMensagens(): void {
    this.mensagem = '';
    this.erro = '';
    this.erroJanela = '';
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
