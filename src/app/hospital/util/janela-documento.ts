import { Directive, HostListener, inject, input, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { CamposComErro, camposComErro, textoErro } from '../../util/erros';
import { DocumentoService } from '../paginas/documento/documento.service';

// O que as três janelas de emitir documento têm em comum
@Directive()
export abstract class JanelaDocumento {
  protected documentoService = inject(DocumentoService);

  atendimentoId = input.required<number>();
  paciente = input.required<string>();
  emitido = output<number>();
  fechada = output<void>();

  campos: CamposComErro = {};
  salvando = false;
  erro = '';

  abstract valido(): boolean;

  protected abstract enviar(): Observable<{ id: number }>;

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    this.enviar().subscribe({
      next: ({ id }) => this.emitido.emit(id),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }
}
