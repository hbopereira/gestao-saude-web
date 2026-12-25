import { Component, DestroyRef, HostListener, Injector, OnInit, afterNextRender, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, interval } from 'rxjs';

import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { formatarPlaca, hoje } from '../../../util/validacoes';
import { Etapa, ViagemMotorista } from '../../model/minhas-viagens';
import { LocalizacaoService } from './localizacao.service';
import { MinhasViagensService } from './minhas-viagens.service';
import { RegistrosService } from './registros.service';
import { aplicar, etapaSeguinte, horaDoToque } from './util/etapas';

const ENVIAR_A_CADA = 15_000;
const ATUALIZAR_A_CADA = 60_000;

const ETAPAS: Record<Etapa, { botao: string; icone: string; pergunta: string }> = {
  saida: { botao: 'Registrar saída', icone: 'bi-play-fill', pergunta: 'Você está saindo agora' },
  destino: { botao: 'Cheguei ao destino', icone: 'bi-geo-alt-fill', pergunta: 'Você chegou ao destino agora' },
  volta: { botao: 'Voltei', icone: 'bi-house-fill', pergunta: 'Você voltou agora' },
};

// Tela do motorista no celular: um botão por vez, que muda conforme a viagem anda
@Component({
  selector: 'app-minhas-viagens',
  imports: [DatePipe, NgFor, NgIf, NgSwitch, NgSwitchCase, NgSwitchDefault, PaginacaoComponent],
  templateUrl: './minhas-viagens.component.html',
  styleUrl: './minhas-viagens.component.css',
})
export class MinhasViagensComponent implements OnInit {
  private service = inject(MinhasViagensService);
  private registros = inject(RegistrosService);
  localizacao = inject(LocalizacaoService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);

  etapas = ETAPAS;
  etapaSeguinte = etapaSeguinte;
  formatarPlaca = formatarPlaca;

  viagens: ViagemMotorista[] = [];
  abertaId: number | null = null;
  // O toque espera o Sim; a hora que vale é a do primeiro toque
  confirmando: { viagem: ViagemMotorista; etapa: Etapa; em: number } | null = null;

  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = false;
  carregou = false;
  erro = '';
  private consulta?: Subscription;

  constructor() {
    interval(ENVIAR_A_CADA).pipe(takeUntilDestroyed()).subscribe(() => this.enviar());
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed()).subscribe(() => this.atualizar());
    this.registros.confirmada.pipe(takeUntilDestroyed()).subscribe((viagem) => {
      // Uma consulta em andamento traria a viagem como estava antes
      if (this.carregando) {
        this.carregar();
      }
      this.trocar(this.comPendentes(viagem));
      this.localizacao.enviar();
    });
    this.registros.recusado.pipe(takeUntilDestroyed()).subscribe((motivo) => {
      this.toast.erro(motivo);
      this.carregar();
    });
    this.destroyRef.onDestroy(() => {
      this.consulta?.unsubscribe();
      this.localizacao.acompanhar(null);
    });
  }

  ngOnInit(): void {
    this.enviar();
    this.carregar();
  }

  get naoEnviado(): boolean {
    return this.registros.falhou && this.registros.pendentes().length > 0;
  }

  get emViagem(): ViagemMotorista | undefined {
    return this.viagens.find((v) => v.status === 'EM_ANDAMENTO');
  }

  // Voltou para esta tela: marca o lugar na hora, sem esperar o próximo intervalo
  @HostListener('document:visibilitychange')
  voltou(): void {
    if (!document.hidden) {
      this.localizacao.retomar();
    }
    this.atualizar();
  }

  @HostListener('window:online')
  atualizar(): void {
    if (!document.hidden) {
      this.enviar();
      if (!this.confirmando) {
        this.carregar();
      }
    }
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.service.listar(this.pagina, this.tamanho).subscribe({
      next: (r) => {
        this.viagens = r.content.map((v) => this.comPendentes(v));
        this.acompanhar();
        this.totalPaginas = r.page.totalPages;
        this.totalRegistros = r.page.totalElements;
        this.carregando = false;
        this.carregou = true;
        this.erro = '';
        if (!this.viagens.some((v) => v.id === this.abertaId)) {
          this.abertaId = this.viagens.find((v) => v.status !== 'CONCLUIDA')?.id ?? null;
        }
      },
      error: (e: HttpErrorResponse) => {
        this.carregando = false;
        // Sem internet, continua mostrando o que já tinha
        this.erro = e.status === 0 ? 'Sem internet. A lista pode estar desatualizada.' : textoErro(e);
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.confirmando = null;
    this.carregar();
  }

  alternar(v: ViagemMotorista): void {
    this.confirmando = null;
    this.abertaId = this.abertaId === v.id ? null : v.id;
  }

  // Por que o botão de saída ainda não pode ser usado
  impedimento(v: ViagemMotorista): string {
    if (v.status !== 'AGENDADA') {
      return '';
    }
    if (v.saidaPrevista.substring(0, 10) > hoje()) {
      const [ano, mes, dia] = v.saidaPrevista.substring(0, 10).split('-');
      return `A saída é liberada em ${dia}/${mes}/${ano}`;
    }
    return this.emViagem ? 'Termine antes a viagem em andamento' : '';
  }

  pedirConfirmacao(viagem: ViagemMotorista, etapa: Etapa): void {
    this.toast.limpar();
    this.confirmando = { viagem, etapa, em: Date.now() };
    this.focar('confirmarEtapa');
  }

  desistir(): void {
    this.confirmando = null;
    this.focar('botaoEtapa');
  }

  confirmar(): void {
    const { viagem, etapa, em } = this.confirmando!;
    this.confirmando = null;
    // Antes de trocar: a localização só vai depois que a saída for gravada
    this.registros.registrar(viagem.id, etapa, em);
    this.trocar(aplicar(viagem, etapa, em));
    this.focar('situacaoViagem');
  }

  hora(em: number): string {
    return horaDoToque(em).substring(11, 16);
  }

  ehHoje(data: string): boolean {
    return data.substring(0, 10) === hoje();
  }

  private trocar(viagem: ViagemMotorista): void {
    this.viagens = this.viagens.map((v) => (v.id === viagem.id ? viagem : v));
    this.acompanhar();
  }

  // A viagem em andamento é sempre a primeira da lista; nas outras páginas ela não aparece, mas continua
  private acompanhar(): void {
    if (this.pagina === 0) {
      this.localizacao.acompanhar(this.emViagem?.id ?? null);
    }
  }

  private enviar(): void {
    this.registros.enviar();
    this.localizacao.enviar();
  }

  // O que ainda não foi enviado já aparece na tela
  private comPendentes(viagem: ViagemMotorista): ViagemMotorista {
    return this.registros.pendentes().filter((r) => r.viagemId === viagem.id)
      .reduce((v, r) => (etapaSeguinte(v) === r.etapa ? aplicar(v, r.etapa, r.em) : v), viagem);
  }

  private focar(id: string): void {
    afterNextRender(() => document.getElementById(id)?.focus({ preventScroll: true }), { injector: this.injector });
  }
}
