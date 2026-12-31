import { Component, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { ExameService } from '../../exame.service';
import { BuscaExameComponent } from '../busca-exame/busca-exame.component';

// Janela do médico: escolhe um ou mais exames da lista do hospital, ou digita outro
@Component({
  selector: 'app-pedir-exame',
  imports: [BuscaExameComponent, FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './pedir-exame.component.html',
})
export class PedirExameComponent implements OnInit {
  private exameService = inject(ExameService);
  private toast = inject(ToastService);
  private injector = inject(Injector);

  atendimentoId = input.required<number>();
  paciente = input.required<string>();
  pedido = output<void>();
  fechada = output<void>();

  texto = '';
  escolhidos: string[] = [];
  motivo = '';
  urgente = false;
  // O médico precisa escolher: o errado some da lista da enfermagem ou é cancelado na alta
  quando: 'AGORA' | 'DEPOIS' | null = null;
  ondeFazer = '';
  salvando = false;
  erro = '';

  private busca = viewChild.required(BuscaExameComponent);

  ngOnInit(): void {
    afterNextRender(() => this.busca().focar(), { injector: this.injector });
  }

  escolhido(nome: string): boolean {
    return this.escolhidos.some((e) => e.toLowerCase() === nome.trim().toLowerCase());
  }

  alternar(nome: string): void {
    this.escolhidos = this.escolhido(nome) ? this.escolhidos.filter((e) => e !== nome) : [...this.escolhidos, nome];
  }

  adicionarTexto(): void {
    if (!preenchido(this.texto)) {
      return;
    }
    const nome = this.busca().nomeDaLista(this.texto);
    if (!this.escolhido(nome)) {
      this.escolhidos = [...this.escolhidos, nome];
    }
    this.texto = '';
    this.busca().limpar();
  }

  valido(): boolean {
    return this.escolhidos.length > 0 && !!this.quando && !this.salvando;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    const depoisDaAlta = this.quando === 'DEPOIS';
    this.exameService.pedir({
      atendimentoId: this.atendimentoId(), exames: this.escolhidos, motivo: this.motivo.trim() || null, urgente: this.urgente,
      depoisDaAlta, ondeFazer: (depoisDaAlta && this.ondeFazer.trim()) || null,
    }).subscribe({
      next: () => {
        this.toast.sucesso(this.escolhidos.length === 1 ? `${this.escolhidos[0]} pedido.` : `${this.escolhidos.length} exames pedidos.`);
        this.pedido.emit();
      },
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
