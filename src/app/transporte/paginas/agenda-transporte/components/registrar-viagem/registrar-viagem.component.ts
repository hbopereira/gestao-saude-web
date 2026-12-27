import { Component, ElementRef, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { Viagem } from '../../../../model/transporte';
import { agora, formatarPlaca } from '../../../../../util/validacoes';
import { ViagemService } from '../../../viagem/viagem.service';
import { textoErro } from '../../../../../util/erros';

// Janela que registra a saída de uma viagem agendada ou a chegada de volta de uma em andamento
@Component({
  selector: 'app-registrar-viagem',
  imports: [DatePipe, FormsModule, JanelaComponent, NgIf],
  templateUrl: './registrar-viagem.component.html',
})
export class RegistrarViagemComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private campoQuando = viewChild.required<ElementRef<HTMLInputElement>>('campoQuando');

  viagem = input.required<Viagem>();

  registrada = output<Viagem>();
  fechada = output<void>();

  momento: 'saida' | 'chegada' = 'saida';
  quando = agora();
  salvando = false;
  erro = '';
  formatarPlaca = formatarPlaca;

  constructor() {
    afterNextRender(() => this.campoQuando().nativeElement.focus());
  }

  ngOnInit(): void {
    this.momento = this.viagem().status === 'EM_ANDAMENTO' ? 'chegada' : 'saida';
  }

  saidaAntesDoDia(): boolean {
    return this.momento === 'saida' && !!this.quando && this.quando.substring(0, 10) < this.viagem().saidaPrevista.substring(0, 10);
  }

  valido(): boolean {
    return !!this.quando && !this.saidaAntesDoDia() && !this.salvando;
  }

  registrar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.viagemService.registrar(this.viagem().id, this.momento, this.quando).subscribe({
      next: (viagem) => this.registrada.emit(viagem),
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
