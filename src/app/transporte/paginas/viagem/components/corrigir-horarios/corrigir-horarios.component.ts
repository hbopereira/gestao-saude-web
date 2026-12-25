import { Component, ElementRef, HostListener, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { textoErro } from '../../../../../util/erros';
import { formatarPlaca } from '../../../../../util/validacoes';
import { Viagem } from '../../../../model/transporte';
import { ViagemService } from '../../viagem.service';

// Janela da coordenação para acertar o que o motorista registrou, ou desfazer a chegada e a volta
@Component({
  selector: 'app-corrigir-horarios',
  imports: [FormsModule, NgIf],
  templateUrl: './corrigir-horarios.component.html',
})
export class CorrigirHorariosComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private campoSaida = viewChild.required<ElementRef<HTMLInputElement>>('campoSaida');

  viagem = input.required<Viagem>();
  corrigida = output<Viagem>();
  fechada = output<void>();

  saida = '';
  destino = '';
  volta = '';
  salvando = false;
  erro = '';
  formatarPlaca = formatarPlaca;

  constructor() {
    afterNextRender(() => this.campoSaida().nativeElement.focus());
  }

  ngOnInit(): void {
    const minuto = (data: string | null) => (data ?? '').substring(0, 16);
    this.saida = minuto(this.viagem().saidaEm);
    this.destino = minuto(this.viagem().chegouDestinoEm);
    this.volta = minuto(this.viagem().retornoEm);
  }

  get concluida(): boolean {
    return this.viagem().status === 'CONCLUIDA';
  }

  salvar(): void {
    if (!this.saida || this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.viagemService.corrigirHorarios(this.viagem().id, this.saida, this.destino || null, this.volta || null).subscribe({
      next: (viagem) => this.corrigida.emit(viagem),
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
