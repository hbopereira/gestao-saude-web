import { Component, ElementRef, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { formatarPlaca, inteiroPositivo } from '../../../../../util/validacoes';
import { Viagem } from '../../../../model/transporte';
import { ViagemService } from '../../viagem.service';

// Janela da coordenação para acertar o que o motorista registrou, ou desfazer a chegada e a volta
@Component({
  selector: 'app-corrigir-horarios',
  imports: [FormsModule, JanelaComponent, NgIf],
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
  kmSaida: number | null = null;
  kmRetorno: number | null = null;
  ocorrencia = '';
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
    this.kmSaida = this.viagem().kmSaida;
    this.kmRetorno = this.viagem().kmRetorno;
    this.ocorrencia = this.viagem().ocorrencia ?? '';
  }

  get concluida(): boolean {
    return this.viagem().status === 'CONCLUIDA';
  }

  kmInvalido(): boolean {
    const { kmSaida, kmRetorno } = this;
    return [kmSaida, kmRetorno].some((km) => km !== null && !inteiroPositivo(km, true))
      || (!!this.volta && kmSaida !== null && kmRetorno !== null && kmRetorno < kmSaida);
  }

  salvar(): void {
    if (!this.saida || this.kmInvalido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.viagemService.corrigir(this.viagem().id, {
      saidaEm: this.saida, chegouDestinoEm: this.destino || null, retornoEm: this.volta || null,
      kmSaida: this.kmSaida, kmRetorno: this.volta ? this.kmRetorno : null, ocorrencia: this.ocorrencia.trim(),
    }).subscribe({
      next: (viagem) => this.corrigida.emit(viagem),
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
