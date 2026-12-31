import { Component, ElementRef, OnDestroy, OnInit, inject, input, model, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime } from 'rxjs';

import { textoErro } from '../../../../../util/erros';
import { ExameService } from '../../exame.service';

// Nome do exame: sugere os da lista do hospital, e o que não está nela pode ser digitado.
// O que vier entre as tags fica ao lado do campo
@Component({
  selector: 'app-busca-exame',
  imports: [FormsModule, NgFor, NgIf],
  templateUrl: './busca-exame.component.html',
})
export class BuscaExameComponent implements OnInit, OnDestroy {
  private exameService = inject(ExameService);

  texto = model('');
  // As sugestões que já foram escolhidas
  marcados = input<string[]>([]);
  escolheu = output<string>();
  // Enter no campo
  confirmou = output<void>();

  sugestoes: string[] = [];
  temMais = false;
  erro = '';

  private pagina = 0;
  private digitacao = new Subject<void>();
  private busca?: Subscription;
  private assinatura = this.digitacao.pipe(debounceTime(300)).subscribe(() => this.buscar(0));
  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  ngOnInit(): void {
    this.buscar(0);
  }

  ngOnDestroy(): void {
    this.assinatura.unsubscribe();
    this.busca?.unsubscribe();
  }

  focar(): void {
    this.campo().nativeElement.focus();
  }

  digitou(texto: string): void {
    this.texto.set(texto);
    this.digitacao.next();
  }

  maisSugestoes(): void {
    this.buscar(this.pagina + 1);
  }

  marcado(nome: string): boolean {
    return this.marcados().some((m) => mesmoNome(m, nome));
  }

  // Se o texto é de um exame da lista, vale o nome da lista
  nomeDaLista(texto: string): string {
    return this.sugestoes.find((s) => mesmoNome(s, texto)) ?? texto.trim();
  }

  limpar(): void {
    this.texto.set('');
    this.buscar(0);
  }

  private buscar(pagina: number): void {
    this.busca?.unsubscribe();
    this.erro = '';
    this.busca = this.exameService.buscarTipos(this.texto(), pagina).subscribe({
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

function mesmoNome(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
