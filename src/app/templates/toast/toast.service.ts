import { Injectable, signal } from '@angular/core';

export interface Toast {
  texto: string;
  erro: boolean;
}

// Mensagens temporárias do sistema, mostradas no canto da tela por ToastComponent
@Injectable({ providedIn: 'root' })
export class ToastService {
  static readonly DURACAO = 6000;

  mensagens = signal<Toast[]>([]);

  // Some sozinho depois de alguns segundos
  sucesso(texto: string): void {
    const toast = this.mostrar(texto, false);
    setTimeout(() => this.fechar(toast), ToastService.DURACAO);
  }

  // Fica até ser fechado ou até a próxima ação, para dar tempo de ler e corrigir
  erro(texto: string): void {
    this.mostrar(texto, true);
  }

  fechar(toast: Toast): void {
    this.mensagens.update((lista) => lista.filter((t) => t !== toast));
  }

  limpar(): void {
    this.mensagens.set([]);
  }

  limparErros(): void {
    this.mensagens.update((lista) => lista.filter((t) => !t.erro));
  }

  // A mensagem nova substitui a anterior do mesmo tipo, para não empilhar
  private mostrar(texto: string, erro: boolean): Toast {
    const toast = { texto, erro };
    this.mensagens.update((lista) => [...lista.filter((t) => t.erro !== erro), toast]);
    return toast;
  }
}
