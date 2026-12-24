import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, catchError, exhaustMap, timer } from 'rxjs';

import { API_URL } from '../../../../constantes/api';
import { ChamadaTv } from '../../../model/atendimento';

const CONSULTAR_A_CADA = 4_000;

// Fica aberta na TV, sem login. Mostra e fala só a senha, o primeiro nome e o local
@Component({
  selector: 'app-tv',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './tv.component.html',
  styleUrl: './tv.component.css',
})
export class TvComponent implements OnInit {
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);
  private chave = inject(ActivatedRoute).snapshot.paramMap.get('chave') ?? '';

  chamadas: ChamadaTv[] = [];
  agora = new Date();
  // O navegador só deixa falar depois de um clique na página
  som = false;
  enderecoInvalido = false;
  semConexao = false;

  private ultima: number | null = null;

  get atual(): ChamadaTv | undefined {
    return this.chamadas[0];
  }

  ngOnInit(): void {
    timer(0, CONSULTAR_A_CADA).pipe(
      exhaustMap(() => this.http.get<ChamadaTv[]>(`${API_URL}/tv/chamadas`, { headers: { 'X-Chave-TV': this.chave } }).pipe(
        catchError((e: HttpErrorResponse) => {
          this.enderecoInvalido = e.status === 404;
          this.semConexao = !this.enderecoInvalido;
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((chamadas) => this.receber(chamadas));
    timer(0, 1_000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => (this.agora = new Date()));
  }

  ligarSom(): void {
    this.som = true;
    this.falar('Som ligado');
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  // Várias chamadas entre uma consulta e outra são faladas na ordem
  receber(chamadas: ChamadaTv[]): void {
    this.enderecoInvalido = this.semConexao = false;
    const novas = this.ultima === null ? [] : chamadas.filter((c) => c.id > this.ultima!);
    this.chamadas = chamadas;
    this.ultima = Math.max(this.ultima ?? 0, ...chamadas.map((c) => c.id));
    novas.reverse().forEach((c) => this.falar(`Senha ${c.senha.split('').join(' ')}. ${c.nome}. ${c.destino}`));
  }

  private falar(texto: string): void {
    if (this.som && 'speechSynthesis' in window) {
      const fala = new SpeechSynthesisUtterance(texto);
      fala.lang = 'pt-BR';
      fala.rate = 0.9;
      window.speechSynthesis.speak(fala);
    }
  }
}
