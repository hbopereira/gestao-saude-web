import { Component, ElementRef, afterNextRender, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje } from '../../../../../util/validacoes';
import { ItemRetorno, LocalRetorno, ResultadoRetorno } from '../../../../model/alta';
import { RetornoService } from '../../retorno.service';

// Janela que registra o que aconteceu com o paciente que precisava voltar
@Component({
  selector: 'app-registrar-retorno',
  imports: [FormsModule, JanelaComponent, NgFor, NgIf],
  templateUrl: './registrar-retorno.component.html',
})
export class RegistrarRetornoComponent {
  private retornoService = inject(RetornoService);
  private toast = inject(ToastService);
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  retorno = input.required<ItemRetorno>();
  local = input.required<LocalRetorno>();
  registrado = output<void>();
  fechado = output<void>();

  opcoes: { valor: ResultadoRetorno; descricao: string; ajuda: string }[] = [
    { valor: 'COMPARECEU', descricao: 'Compareceu', ajuda: 'Sai da lista' },
    { valor: 'REMARCADO', descricao: 'Remarcado', ajuda: 'Continua na lista, com a nova data' },
    { valor: 'NAO_LOCALIZADO', descricao: 'Não localizado', ajuda: 'Sai da lista. Use depois de tentar contato' },
  ];

  hoje = hoje();
  resultado: ResultadoRetorno | null = null;
  novaData = '';
  observacao = '';
  salvando = false;
  erro = '';

  constructor() {
    afterNextRender(() => this.elemento.nativeElement.querySelector<HTMLInputElement>('input[type=radio]')?.focus());
  }

  valido(): boolean {
    return !!this.resultado && (this.resultado !== 'REMARCADO' || this.novaData >= this.hoje) && !this.salvando;
  }

  registrar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.retornoService.registrar(this.local(), this.retorno().id, {
      resultado: this.resultado!, novaData: this.resultado === 'REMARCADO' ? this.novaData : null, observacao: this.observacao.trim() || null,
    }).subscribe({
      next: () => {
        this.toast.sucesso(`Retorno de ${this.retorno().pacienteNome} registrado.`);
        this.registrado.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechado.emit();
    }
  }
}
