import { Component, OnDestroy, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { PacienteCadastro, PessoaViagem } from '../../../../model/transporte';
import { ViagemService } from '../../../viagem/viagem.service';

const MINIMO_LETRAS = 3;

// Nome digitado livremente, com sugestões do cadastro de pacientes.
// Escolher uma sugestão leva a viagem ao histórico do paciente; não escolher também vale
@Component({
  selector: 'app-nome-passageiro',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './nome-passageiro.component.html',
})
export class NomePassageiroComponent implements OnDestroy {
  private viagemService = inject(ViagemService);

  // O campo altera a própria pessoa
  pessoa = input.required<PessoaViagem>();
  inputId = input.required<string>();
  // Enter sem sugestão escolhida
  enter = output<void>();

  sugestoes: PacienteCadastro[] = [];
  destacada = -1;

  private digitacao = new Subject<string>();
  private assinatura = this.digitacao.pipe(
    debounceTime(300),
    // Se a busca falhar, o nome digitado continua valendo
    switchMap((texto) => texto.length < MINIMO_LETRAS ? of([])
      : this.viagemService.buscarPacientes(texto).pipe(catchError(() => of([])))),
  ).subscribe((pacientes) => {
    this.sugestoes = pacientes;
    this.destacada = -1;
  });

  ngOnDestroy(): void {
    this.assinatura.unsubscribe();
  }

  digitar(texto: string): void {
    this.pessoa().nome = texto;
    this.pessoa().pacienteId = undefined;
    this.digitacao.next(texto.trim());
  }

  escolher(paciente: PacienteCadastro): void {
    this.pessoa().nome = paciente.nome;
    this.pessoa().pacienteId = paciente.id;
    this.fechar();
  }

  fechar(): void {
    this.sugestoes = [];
    this.destacada = -1;
    // Descarta a busca que ainda não voltou
    this.digitacao.next('');
  }

  teclar(evento: KeyboardEvent): void {
    if (evento.key === 'Enter') {
      const escolhida = this.sugestoes[this.destacada];
      if (escolhida) {
        evento.preventDefault();
        this.escolher(escolhida);
      } else {
        this.fechar();
        this.enter.emit();
      }
    } else if (evento.key === 'Escape' && this.sugestoes.length) {
      // Fecha só as sugestões, não a janela
      evento.stopPropagation();
      this.fechar();
    } else if (this.sugestoes.length && (evento.key === 'ArrowDown' || evento.key === 'ArrowUp')) {
      evento.preventDefault();
      const passo = evento.key === 'ArrowDown' ? 1 : -1;
      this.destacada = Math.max(-1, Math.min(this.sugestoes.length - 1, this.destacada + passo));
    }
  }
}
