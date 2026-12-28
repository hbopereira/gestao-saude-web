import { Component, ElementRef, HostListener, OnDestroy, effect, forwardRef, inject, input, untracked } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Observable, Subject, Subscription, debounceTime } from 'rxjs';

import { Pagina } from '../../model/pagina';

let proximoId = 0;

// Campo de seleção com busca no servidor e paginação sob demanda: em vez de baixar
// o cadastro inteiro, pede uma página por vez enquanto o usuário digita ou rola a lista.
// Funciona com [(ngModel)] sobre o id do item.
@Component({
  selector: 'app-busca-select',
  imports: [NgFor, NgIf],
  templateUrl: './busca-select.component.html',
  styleUrl: './busca-select.component.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BuscaSelectComponent), multi: true }],
})
export class BuscaSelectComponent<T extends { id?: number }> implements ControlValueAccessor, OnDestroy {
  private elemento = inject(ElementRef<HTMLElement>);

  // Busca uma página: (texto digitado, número da página) => página da API
  buscar = input.required<(texto: string, pagina: number) => Observable<Pagina<T>>>();
  rotulo = input.required<(item: T) => string>();
  inputId = input<string>(`busca-select-${proximoId++}`);
  placeholder = input('Digite para buscar...');
  // Item que a própria tela pode escolher, para o campo saber que nome mostrar
  conhecido = input<T | null>(null);

  get listaId(): string {
    return `${this.inputId()}-lista`;
  }

  texto = '';
  itens: T[] = [];
  aberto = false;
  carregando = false;
  destacado = -1;
  desabilitado = false;

  private selecionado: T | null = null;
  private valor: number | null = null;
  private pagina = 0;
  private totalPaginas = 0;
  private digitacao = new Subject<string>();
  private assinaturas = new Subscription();
  private requisicao?: Subscription;

  private aoMudar: (valor: number | null) => void = () => {};
  private aoTocar: () => void = () => {};

  constructor() {
    // Espera o usuário parar de digitar antes de consultar a API
    this.assinaturas.add(
      this.digitacao.pipe(debounceTime(300)).subscribe((texto) => this.carregar(texto, 0)),
    );
    // O item conhecido pode chegar da API depois do valor
    effect(() => {
      this.conhecido();
      untracked(() => this.mostrarConhecido());
    });
  }

  get temMais(): boolean {
    return this.pagina + 1 < this.totalPaginas;
  }

  get idDestacado(): string | null {
    return this.destacado >= 0 ? `${this.listaId}-${this.destacado}` : null;
  }

  abrir(): void {
    if (this.desabilitado || this.aberto) {
      return;
    }
    this.aberto = true;
    this.carregar(this.textoDeBusca(), 0);
  }

  digitar(texto: string): void {
    this.texto = texto;
    this.aberto = true;
    // Mudar o texto desfaz a seleção até o usuário escolher outro item
    if (this.selecionado) {
      this.selecionado = null;
      this.atualizarValor(null);
    }
    this.digitacao.next(texto);
  }

  escolher(item: T): void {
    this.selecionado = item;
    this.texto = this.rotulo()(item);
    this.aberto = false;
    this.atualizarValor(item.id ?? null);
  }

  limpar(): void {
    this.selecionado = null;
    this.texto = '';
    this.atualizarValor(null);
    this.elemento.nativeElement.querySelector('input')?.focus();
  }

  // Carrega a próxima página ao chegar perto do fim da lista
  rolar(evento: Event): void {
    const lista = evento.target as HTMLElement;
    if (lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 40) {
      this.carregarMais();
    }
  }

  carregarMais(): void {
    if (this.temMais && !this.carregando) {
      this.carregar(this.textoDeBusca(), this.pagina + 1);
    }
  }

  teclar(evento: KeyboardEvent): void {
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        if (!this.aberto) {
          this.abrir();
          return;
        }
        this.destacado = Math.min(this.destacado + 1, this.itens.length - 1);
        if (this.destacado >= this.itens.length - 3) {
          this.carregarMais();
        }
        this.mostrarDestacado();
        break;
      case 'ArrowUp':
        evento.preventDefault();
        this.destacado = Math.max(this.destacado - 1, 0);
        this.mostrarDestacado();
        break;
      case 'Enter':
        if (this.aberto && this.itens[this.destacado]) {
          evento.preventDefault();
          this.escolher(this.itens[this.destacado]);
        }
        break;
      case 'Escape':
        this.fechar();
        break;
    }
  }

  @HostListener('document:mousedown', ['$event'])
  clicarFora(evento: MouseEvent): void {
    if (this.aberto && !this.elemento.nativeElement.contains(evento.target as Node)) {
      this.fechar();
    }
  }

  // ControlValueAccessor
  writeValue(valor: number | null): void {
    this.valor = valor ?? null;
    // Valor limpo pela tela (ex.: depois de salvar): esvazia o campo
    if (this.valor === null) {
      this.selecionado = null;
      this.texto = '';
    } else {
      this.mostrarConhecido();
    }
  }

  private mostrarConhecido(): void {
    const item = this.conhecido();
    if (item && item.id === this.valor && this.selecionado?.id !== this.valor) {
      this.selecionado = item;
      this.texto = this.rotulo()(item);
    }
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.aoMudar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado = desabilitado;
  }

  ngOnDestroy(): void {
    this.assinaturas.unsubscribe();
    this.requisicao?.unsubscribe();
  }

  private fechar(): void {
    this.aberto = false;
    this.destacado = -1;
    this.aoTocar();
    // Saiu sem escolher: volta a mostrar o item selecionado (ou nada)
    this.texto = this.selecionado ? this.rotulo()(this.selecionado) : '';
  }

  // Com um item escolhido, abrir a lista mostra todos, não só o escolhido
  private textoDeBusca(): string {
    return this.selecionado ? '' : this.texto;
  }

  private carregar(texto: string, pagina: number): void {
    this.requisicao?.unsubscribe();
    this.carregando = true;
    this.requisicao = this.buscar()(texto, pagina).subscribe({
      next: (resposta) => {
        this.itens = pagina === 0 ? resposta.content : [...this.itens, ...resposta.content];
        this.pagina = resposta.page.number;
        this.totalPaginas = resposta.page.totalPages;
        if (pagina === 0) {
          this.destacado = this.itens.length ? 0 : -1;
        }
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
      },
    });
  }

  private atualizarValor(valor: number | null): void {
    if (valor !== this.valor) {
      this.valor = valor;
      this.aoMudar(valor);
    }
  }

  private mostrarDestacado(): void {
    const id = this.idDestacado;
    if (id) {
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest' }));
    }
  }
}
