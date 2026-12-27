import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { agora, preenchido } from '../../../../../util/validacoes';
import { Exame } from '../../../../model/exame';
import { ExameService } from '../../exame.service';
import { AnexosExameComponent } from '../anexos-exame/anexos-exame.component';

// Janela para digitar o que veio do laboratório ou do aparelho
@Component({
  selector: 'app-informar-resultado',
  imports: [AnexosExameComponent, ErroCampoDirective, FormsModule, JanelaComponent, NgIf],
  templateUrl: './informar-resultado.component.html',
})
export class InformarResultadoComponent implements OnInit {
  private exameService = inject(ExameService);
  private injector = inject(Injector);

  exame = input.required<Exame>();
  salvo = output<void>();
  // Os arquivos são guardados na hora, mesmo que a pessoa não salve o resultado
  anexoMudou = output<void>();
  fechada = output<void>();

  resultado = '';
  anexos = 0;
  prontoEm = agora();
  campos: CamposComErro = {};
  salvando = false;
  erro = '';

  private campo = viewChild.required<ElementRef<HTMLTextAreaElement>>('campo');

  ngOnInit(): void {
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  valido(): boolean {
    return (preenchido(this.resultado) || this.anexos > 0) && !!this.prontoEm && !this.salvando;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    this.exameService.informarResultado(this.exame().id, this.resultado.trim(), this.prontoEm).subscribe({
      next: () => this.salvo.emit(),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.campos = camposComErro(e);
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
