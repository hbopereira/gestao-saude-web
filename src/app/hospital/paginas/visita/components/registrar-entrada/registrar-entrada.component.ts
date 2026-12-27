import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { InternadoVisita, RegrasVisita, TipoVisita } from '../../../../model/visita';
import { avisosEntrada } from '../../../../util/visita';
import { VisitaService } from '../../visita.service';

// Janela da recepção para quem vai ficar com o paciente
@Component({
  selector: 'app-registrar-entrada',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './registrar-entrada.component.html',
})
export class RegistrarEntradaComponent implements OnInit {
  private visitaService = inject(VisitaService);
  private injector = inject(Injector);

  internado = input.required<InternadoVisita>();
  regras = input<RegrasVisita | null>(null);
  // Nome de quem entrou
  registrada = output<string>();
  fechada = output<void>();

  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  tipo: TipoVisita = 'VISITA';
  nome = '';
  documento = '';
  parentesco = '';
  campos: CamposComErro = {};
  salvando = false;
  erro = '';

  ngOnInit(): void {
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  avisos(): string[] {
    return avisosEntrada(this.tipo, this.internado(), this.regras());
  }

  valido(): boolean {
    return !this.salvando && preenchido(this.nome) && preenchido(this.documento);
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    const nome = this.nome.trim();
    this.visitaService.entrar({
      internacaoId: this.internado().id, tipo: this.tipo, nome, documento: this.documento.trim(), parentesco: this.parentesco.trim() || null,
    }).subscribe({
      next: () => this.registrada.emit(nome),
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
