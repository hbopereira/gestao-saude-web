import { Component, ElementRef, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { ItemSaida } from '../../../../model/alta';
import { AtendimentoService } from '../../atendimento.service';

// O número do documento oficial, quando ele fica pronto depois da saída
@Component({
  selector: 'app-declaracao-obito',
  imports: [FormsModule, JanelaComponent, NgIf],
  templateUrl: './declaracao-obito.component.html',
})
export class DeclaracaoObitoComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);
  private injector = inject(Injector);

  item = input.required<ItemSaida>();
  salva = output<void>();
  fechada = output<void>();

  numero = '';
  salvando = false;
  erro = '';

  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  ngOnInit(): void {
    afterNextRender(() => this.campo().nativeElement.focus(), { injector: this.injector });
  }

  valido(): boolean {
    return preenchido(this.numero) && !this.salvando;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.atendimentoService.informarDeclaracaoObito(this.item().id, this.numero.trim()).subscribe({
      next: () => {
        this.toast.sucesso('Número da declaração salvo.');
        this.salva.emit();
      },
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
