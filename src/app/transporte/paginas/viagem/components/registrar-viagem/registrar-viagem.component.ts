import { Component, ElementRef, HostListener, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { DatePipe, DecimalPipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Viagem } from '../../../../model/transporte';
import { agora, formatarPlaca, inteiroPositivo } from '../../../../../util/validacoes';
import { ViagemService } from '../../viagem.service';
import { textoErro } from '../../../../../util/erros';

// Janela que registra a saída de uma viagem agendada ou a chegada de uma em andamento, ao destino ou de volta
@Component({
  selector: 'app-registrar-viagem',
  imports: [DatePipe, DecimalPipe, FormsModule, NgIf],
  templateUrl: './registrar-viagem.component.html',
})
export class RegistrarViagemComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private campoQuando = viewChild.required<ElementRef<HTMLInputElement>>('campoQuando');

  viagem = input.required<Viagem>();
  // A ambulância deixou o paciente; a viagem continua até a volta
  noDestino = input(false);

  registrada = output<Viagem>();
  fechada = output<void>();

  momento: 'saida' | 'chegada' | 'destino' = 'saida';
  quando = agora();
  km: number | null = null;
  salvando = false;
  erro = '';
  formatarPlaca = formatarPlaca;

  constructor() {
    afterNextRender(() => this.campoQuando().nativeElement.focus());
  }

  ngOnInit(): void {
    this.momento = this.noDestino() ? 'destino' : this.viagem().status === 'EM_ANDAMENTO' ? 'chegada' : 'saida';
  }

  saidaAntesDoDia(): boolean {
    return this.momento === 'saida' && !!this.quando && this.quando.substring(0, 10) < this.viagem().saidaPrevista.substring(0, 10);
  }

  valido(): boolean {
    return !!this.quando && !this.saidaAntesDoDia() && (this.km === null || inteiroPositivo(this.km, true)) && !this.salvando;
  }

  registrar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    const requisicao = this.momento === 'destino' ? this.viagemService.chegarAoDestino(this.viagem().id, this.quando)
      : this.viagemService.registrar(this.viagem().id, this.momento, this.quando, this.km);
    requisicao.subscribe({
      next: (viagem) => this.registrada.emit(viagem),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
