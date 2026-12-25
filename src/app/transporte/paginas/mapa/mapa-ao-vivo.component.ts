import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, Subscription, catchError, exhaustMap, filter, timer } from 'rxjs';

import { PontoCaminho, VeiculoNoMapa } from '../../model/rastreamento';
import { textoErro } from '../../../util/erros';
import { formatarPlaca, formatarTelefone, hoje } from '../../../util/validacoes';
import { MapaComponent, Marcador } from './components/mapa/mapa.component';
import { RastreamentoService } from './rastreamento.service';
import { haQuanto, semSinal, situacao } from './util/situacao';

const CONSULTAR_A_CADA = 15_000;

@Component({
  selector: 'app-mapa-ao-vivo',
  imports: [DatePipe, FormsModule, MapaComponent, NgFor, NgIf, RouterLink],
  templateUrl: './mapa-ao-vivo.component.html',
})
export class MapaAoVivoComponent implements OnInit {
  private service = inject(RastreamentoService);
  private destroyRef = inject(DestroyRef);
  private rota = inject(ActivatedRoute);

  formatarPlaca = formatarPlaca;
  formatarTelefone = formatarTelefone;
  haQuanto = haQuanto;
  semSinal = semSinal;
  situacao = situacao;

  veiculos: VeiculoNoMapa[] = [];
  marcadores: Marcador[] = [];
  escolhidoId: number | null = null;
  caminho: [number, number][] = [];
  mostrarCaminho = true;
  atualizadoEm: Date | null = null;
  erro = '';
  // Veio da agenda, mas a viagem já terminou
  terminada = false;

  private pontos: PontoCaminho[] = [];
  private consultaCaminho?: Subscription;

  get escolhido(): VeiculoNoMapa | undefined {
    return this.veiculos.find((v) => v.viagemId === this.escolhidoId);
  }

  ngOnInit(): void {
    this.escolhidoId = Number(this.rota.snapshot.queryParamMap.get('viagem')) || null;
    timer(0, CONSULTAR_A_CADA).pipe(
      // Com a aba escondida não consulta; ao voltar, atualiza na próxima vez
      filter(() => !document.hidden || !this.atualizadoEm),
      exhaustMap(() => this.service.emViagem().pipe(
        catchError((e: HttpErrorResponse) => {
          this.erro = textoErro(e);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((veiculos) => this.receber(veiculos));
    this.destroyRef.onDestroy(() => this.consultaCaminho?.unsubscribe());
  }

  escolher(id: number): void {
    if (id === this.escolhidoId) {
      return;
    }
    this.escolhidoId = id;
    this.terminada = false;
    this.limparCaminho();
    this.buscarCaminho();
  }

  // Desligar só esconde; ao ligar de novo não precisa buscar tudo
  montarCaminho(): void {
    this.caminho = this.mostrarCaminho ? this.pontos.map((p) => [p.latitude, p.longitude]) : [];
  }

  // Viagem de mais de um dia mostra também a data
  formatoHora(data: string): string {
    return data.startsWith(hoje()) ? 'HH:mm' : 'dd/MM HH:mm';
  }

  private receber(veiculos: VeiculoNoMapa[]): void {
    this.erro = '';
    this.atualizadoEm = new Date();
    this.veiculos = veiculos;
    this.marcadores = veiculos.filter((v) => v.posicao).map((v) => ({
      id: v.viagemId,
      latitude: v.posicao!.latitude,
      longitude: v.posicao!.longitude,
      titulo: `${v.modelo} ${formatarPlaca(v.placa)}, ${v.destino}`,
      semSinal: semSinal(v),
    }));
    if (this.escolhidoId && !this.escolhido) {
      this.terminada = true;
      this.escolhidoId = null;
      this.limparCaminho();
    }
    this.buscarCaminho();
  }

  private limparCaminho(): void {
    this.consultaCaminho?.unsubscribe();
    this.pontos = [];
    this.montarCaminho();
  }

  // Se falhar, a próxima atualização tenta de novo
  private buscarCaminho(): void {
    if (!this.escolhidoId) {
      return;
    }
    this.consultaCaminho?.unsubscribe();
    const aposId = this.pontos.reduce((maior, p) => Math.max(maior, p.id), 0);
    this.consultaCaminho = this.service.caminho(this.escolhidoId, aposId).subscribe({
      next: (novos) => {
        if (novos.length) {
          // O que o celular guardou sem internet chega depois, mas entra no lugar certo
          this.pontos = [...this.pontos, ...novos].sort((a, b) => a.registradaEm.localeCompare(b.registradaEm));
          this.montarCaminho();
        }
      },
      error: () => {},
    });
  }
}
