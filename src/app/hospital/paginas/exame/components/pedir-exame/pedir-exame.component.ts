import { Component, ElementRef, Injector, OnDestroy, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime } from 'rxjs';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { ExameService } from '../../exame.service';

// Janela do médico: escolhe um ou mais exames da lista do hospital, ou digita outro
@Component({
  selector: 'app-pedir-exame',
  imports: [FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './pedir-exame.component.html',
})
export class PedirExameComponent implements OnInit, OnDestroy {
  private exameService = inject(ExameService);
  private toast = inject(ToastService);
  private injector = inject(Injector);

  atendimentoId = input.required<number>();
  paciente = input.required<string>();
  pedido = output<void>();
  fechada = output<void>();

  texto = '';
  sugestoes: string[] = [];
  temMais = false;
  escolhidos: string[] = [];
  motivo = '';
  urgente = false;
  // O médico precisa escolher: o errado some da lista da enfermagem ou é cancelado na alta
  quando: 'AGORA' | 'DEPOIS' | null = null;
  ondeFazer = '';
  salvando = false;
  erro = '';

  private pagina = 0;
  private digitacao = new Subject<void>();
  private busca?: Subscription;
  private assinatura = this.digitacao.pipe(debounceTime(300)).subscribe(() => this.buscar(0));
  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  ngOnInit(): void {
    this.buscar(0);
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  ngOnDestroy(): void {
    this.assinatura.unsubscribe();
    this.busca?.unsubscribe();
  }

  digitou(): void {
    this.digitacao.next();
  }

  maisSugestoes(): void {
    this.buscar(this.pagina + 1);
  }

  escolhido(nome: string): boolean {
    return this.escolhidos.some((e) => e.toLowerCase() === nome.trim().toLowerCase());
  }

  alternar(nome: string): void {
    this.escolhidos = this.escolhido(nome) ? this.escolhidos.filter((e) => e !== nome) : [...this.escolhidos, nome];
  }

  // Se o texto é de um exame da lista, vale o nome da lista
  adicionarTexto(): void {
    if (!preenchido(this.texto)) {
      return;
    }
    const digitado = this.texto.trim();
    const nome = this.sugestoes.find((s) => s.toLowerCase() === digitado.toLowerCase()) ?? digitado;
    if (!this.escolhido(nome)) {
      this.escolhidos = [...this.escolhidos, nome];
    }
    this.texto = '';
    this.buscar(0);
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

  private buscar(pagina: number): void {
    this.busca?.unsubscribe();
    this.busca = this.exameService.buscarTipos(this.texto, pagina).subscribe({
      next: (r) => {
        const nomes = r.content.map((t) => t.nome);
        this.sugestoes = pagina ? [...this.sugestoes, ...nomes] : nomes;
        this.pagina = pagina;
        this.temMais = pagina + 1 < r.page.totalPages;
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }
}
