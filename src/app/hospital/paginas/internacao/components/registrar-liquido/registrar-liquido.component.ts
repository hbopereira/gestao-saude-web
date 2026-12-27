import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { agora, inteiroPositivo } from '../../../../../util/validacoes';
import { TIPOS_LIQUIDO } from '../../../../constantes/liquido';
import { TipoLiquido } from '../../../../model/liquido';
import { InternacaoService } from '../../internacao.service';

const MAXIMO_ML = 5000;

// Janela para anotar o que o paciente recebeu ou eliminou
@Component({
  selector: 'app-registrar-liquido',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './registrar-liquido.component.html',
})
export class RegistrarLiquidoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private injector = inject(Injector);

  internacaoId = input.required<number>();
  paciente = input.required<string>();
  registrado = output<void>();
  fechada = output<void>();

  private campo = viewChild.required<ElementRef<HTMLSelectElement>>('campo');

  tipo: TipoLiquido | null = null;
  quantidade: number | null = null;
  medidoEm = agora();
  observacao = '';
  campos: CamposComErro = {};
  salvando = false;
  erro = '';

  tipos = (entrada: boolean) => TIPOS_LIQUIDO.filter((t) => t.entrada === entrada);

  ngOnInit(): void {
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  valido(): boolean {
    return !this.salvando && !!this.tipo && inteiroPositivo(this.quantidade) && this.quantidade! <= MAXIMO_ML && !!this.medidoEm;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    this.internacaoService.registrarLiquido(this.internacaoId(), {
      tipo: this.tipo!, quantidade: this.quantidade!, medidoEm: this.medidoEm, observacao: this.observacao.trim() || null,
    }).subscribe({
      next: () => this.registrado.emit(),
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
