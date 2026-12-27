import { Component, OnInit, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { ItemLeito } from '../../../../model/internacao';
import { InternacaoService } from '../../internacao.service';

// Janela com os leitos livres, para internar ou trocar
@Component({
  selector: 'app-escolher-leito',
  imports: [FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './escolher-leito.component.html',
})
export class EscolherLeitoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);

  internacaoId = input.required<number>();
  paciente = input.required<string>();
  troca = input(false);
  // Nome do leito
  escolhido = output<string>();
  fechada = output<void>();

  livres: ItemLeito[] = [];
  leitoId: number | null = null;
  carregando = true;
  salvando = false;
  erro = '';


  ngOnInit(): void {
    this.carregar();
  }

  private carregar(): void {
    this.internacaoService.mapa().subscribe({
      next: (leitos) => {
        this.livres = leitos.filter((l) => !l.internacaoId && !l.limpeza);
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  confirmar(): void {
    const leito = this.livres.find((l) => l.id === this.leitoId);
    if (!leito || this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.internacaoService.escolherLeito(this.internacaoId(), leito.id).subscribe({
      next: () => this.escolhido.emit(leito.nome),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
        this.leitoId = null;
        this.carregar();
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
