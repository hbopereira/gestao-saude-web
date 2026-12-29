import { Component, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { hoje, preenchido } from '../../../../../util/validacoes';
import { ENCAMINHAMENTOS_PAPEL } from '../../constantes/encaminhamentos-papel';
import { Conduta, ItemFila, Medico } from '../../../../model/atendimento';
import { novaTransferencia, transferenciaValida } from '../../../../util/conduta';
import { horaOuDia } from '../../../../util/tempo';
import { AtendimentoService } from '../../atendimento.service';
import { TransferenciaComponent } from '../../../../templates/transferencia/transferencia.component';

// O médico atendeu sem o computador: a enfermagem copia a ficha para o paciente sair da fila
@Component({
  selector: 'app-atendido-papel',
  imports: [BuscaSelectComponent, ErroCampoDirective, FormsModule, NgFor, NgIf, TransferenciaComponent],
  templateUrl: './atendido-papel.component.html',
})
export class AtendidoPapelComponent {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  item = input.required<ItemFila>();
  fechada = output<void>();

  medicoId: number | null = null;
  dia = hoje();
  hora = '';
  avaliacao = '';
  diagnostico = '';
  cid = '';
  conduta: Conduta | null = null;
  transferencia = novaTransferencia();
  campos: CamposComErro = {};
  salvando = false;

  encaminhamentos = ENCAMINHAMENTOS_PAPEL;
  hoje = hoje();
  horaOuDia = horaOuDia;
  buscarMedicos = (texto: string, pagina: number) => this.atendimentoService.medicos(texto, pagina);
  rotuloMedico = (m: Medico) => m.registroConselho ? `${m.nome} (${m.registroConselho})` : m.nome;

  get ajuda(): string {
    return this.encaminhamentos.find((e) => e.valor === this.conduta)?.ajuda ?? '';
  }

  valido(): boolean {
    return !!this.medicoId && !!this.dia && !!this.hora && preenchido(this.diagnostico) && !!this.conduta
      && (this.conduta !== 'TRANSFERENCIA' || transferenciaValida(this.transferencia));
  }

  salvar(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.atendimentoService.registrarPapel(this.item().id, {
      medicoId: this.medicoId, atendidoEm: `${this.dia}T${this.hora}`, avaliacao: this.avaliacao.trim() || null,
      diagnostico: this.diagnostico.trim(), cid: this.cid.trim() || null, conduta: this.conduta,
      transferencia: this.conduta === 'TRANSFERENCIA' ? this.transferencia : null,
    }).subscribe({
      next: () => {
        this.toast.sucesso(`Atendimento da senha ${this.item().senha} registrado.`);
        this.fechada.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
