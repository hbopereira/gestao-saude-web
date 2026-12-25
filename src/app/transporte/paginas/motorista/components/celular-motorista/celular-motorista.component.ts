import { Component, DestroyRef, HostListener, OnInit, inject, input, output } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { EMPTY, catchError, exhaustMap, timer } from 'rxjs';
import qrcode from 'qrcode-generator';

import { API_URL } from '../../../../../constantes/api';
import { textoErro } from '../../../../../util/erros';
import { CelularMotorista } from '../../../../model/rastreamento';
import { Motorista } from '../../../../model/transporte';
import { RastreamentoService } from '../../../mapa/rastreamento.service';
import { haQuanto } from '../../../mapa/util/situacao';

const CONSULTAR_A_CADA = 5_000;

// Uma posição a cada 30 segundos andando e um aviso a cada 5 minutos parado; sem internet, guarda para enviar depois
const AJUSTES = 'accuracy=high&distance=0&interval=30&heartbeat=300&buffer=true&stop_detection=true';

// Configura o aplicativo Traccar Client no celular do motorista
@Component({
  selector: 'app-celular-motorista',
  imports: [NgIf],
  templateUrl: './celular-motorista.component.html',
})
export class CelularMotoristaComponent implements OnInit {
  private service = inject(RastreamentoService);
  private destroyRef = inject(DestroyRef);
  private sanitizer = inject(DomSanitizer);

  motorista = input.required<Motorista>();
  fechada = output<void>();

  haQuanto = haQuanto;
  servidor = `${location.origin}${API_URL}/posicoes`;
  // O celular não alcança o endereço que só existe neste computador, e sem https o caminho iria aberto pela internet
  semAcessoExterno = location.protocol !== 'https:';
  celular: CelularMotorista | null = null;
  imagem: SafeUrl | null = null;
  confirmandoTroca = false;
  trocando = false;
  erro = '';

  // Continua consultando, para a janela avisar quando o celular conectar
  ngOnInit(): void {
    timer(0, CONSULTAR_A_CADA).pipe(
      exhaustMap(() => this.service.celular(this.motorista().id!).pipe(
        catchError((e: HttpErrorResponse) => {
          this.erro = textoErro(e);
          return EMPTY;
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((celular) => {
      // A resposta pedida antes da troca traria o código antigo
      if (!this.trocando) {
        this.erro = '';
        this.mostrar(celular);
      }
    });
  }

  trocar(): void {
    this.trocando = true;
    this.service.trocarCodigo(this.motorista().id!).subscribe({
      next: (celular) => {
        this.trocando = this.confirmandoTroca = false;
        this.mostrar(celular);
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.trocando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    this.fechada.emit();
  }

  private mostrar(celular: CelularMotorista): void {
    if (celular.codigo !== this.celular?.codigo) {
      const qr = qrcode(0, 'M');
      qr.addData(`${this.servidor}?id=${celular.codigo}&${AJUSTES}`);
      qr.make();
      // Imagem gerada aqui mesmo: o código não passa por nenhum site
      this.imagem = this.sanitizer.bypassSecurityTrustUrl(qr.createDataURL(5, 20));
    }
    this.celular = celular;
  }
}
