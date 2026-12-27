import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { textoErro } from '../../../../../util/erros';
import { InternadoVisita } from '../../../../model/visita';
import { VisitaService } from '../../visita.service';

// O recado de quem cuida do paciente para quem libera a entrada
@Component({
  selector: 'app-aviso-visitas',
  imports: [FormsModule, JanelaComponent, NgIf],
  templateUrl: './aviso-visitas.component.html',
})
export class AvisoVisitasComponent implements OnInit {
  private visitaService = inject(VisitaService);
  private injector = inject(Injector);

  internado = input.required<InternadoVisita>();
  salvo = output<void>();
  fechada = output<void>();

  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  aviso = '';
  salvando = false;
  erro = '';

  ngOnInit(): void {
    this.aviso = this.internado().aviso ?? '';
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  mudou(): boolean {
    return !this.salvando && this.aviso.trim() !== (this.internado().aviso ?? '');
  }

  salvar(): void {
    this.salvando = true;
    this.erro = '';
    this.visitaService.avisar(this.internado().id, this.aviso.trim()).subscribe({
      next: () => this.salvo.emit(),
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
