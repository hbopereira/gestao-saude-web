import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { Medicao } from '../../../../model/internacao';
import { InternacaoService } from '../../internacao.service';

type Sinal = Exclude<keyof Medicao, 'anotacao'>;

// Janela da enfermagem: os sinais medidos agora ou só uma anotação
@Component({
  selector: 'app-medir-sinais',
  imports: [ErroCampoDirective, FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './medir-sinais.component.html',
})
export class MedirSinaisComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);
  private injector = inject(Injector);
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  internacaoId = input.required<number>();
  // Leito e nome
  paciente = input.required<string>();
  medido = output<void>();
  fechada = output<void>();

  sinais: { campo: Sinal; rotulo: string; passo: number }[] = [
    { campo: 'temperatura', rotulo: 'Temperatura (°C)', passo: 0.1 },
    { campo: 'pressaoSistolica', rotulo: 'Pressão máxima', passo: 1 },
    { campo: 'pressaoDiastolica', rotulo: 'Pressão mínima', passo: 1 },
    { campo: 'saturacao', rotulo: 'Oxigênio (%)', passo: 1 },
    { campo: 'batimentos', rotulo: 'Batimentos', passo: 1 },
    { campo: 'respiracao', rotulo: 'Respirações', passo: 1 },
    { campo: 'glicemia', rotulo: 'Glicemia', passo: 1 },
    { campo: 'dor', rotulo: 'Dor (0 a 10)', passo: 1 },
  ];
  dados: Medicao = {
    pressaoSistolica: null, pressaoDiastolica: null, batimentos: null, respiracao: null, temperatura: null, saturacao: null, glicemia: null,
    dor: null, anotacao: null,
  };
  campos: CamposComErro = {};
  salvando = false;
  erro = '';


  ngOnInit(): void {
    afterNextRender(() => this.elemento.nativeElement.querySelector('input')?.focus(), { injector: this.injector });
  }

  valido(): boolean {
    return !this.salvando && (this.sinais.some((s) => this.dados[s.campo] !== null) || preenchido(this.dados.anotacao));
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    this.internacaoService.medir(this.internacaoId(), this.dados).subscribe({
      next: ({ alterados }) => {
        // Fora do limite fica na tela até alguém fechar
        if (alterados) {
          this.toast.erro(`Salvo. Fora do limite: ${alterados}. Avise o médico.`);
        } else {
          this.toast.sucesso(`Registro de ${this.paciente()} salvo.`);
        }
        this.medido.emit();
      },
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
