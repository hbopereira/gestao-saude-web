import { Component, inject, output } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Paciente } from '../../../../../model/paciente';
import { PacienteService } from '../../../../../paginas/paciente/paciente.service';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { MascaraDirective } from '../../../../../templates/mascara/mascara.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { cnsValido, cpfValido, hoje, preenchido } from '../../../../../util/validacoes';

// Cadastro rápido no balcão, sem sair da recepção. O restante se completa depois, na tela de pacientes
@Component({
  selector: 'app-novo-paciente',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective],
  templateUrl: './novo-paciente.component.html',
})
export class NovoPacienteComponent {
  private pacienteService = inject(PacienteService);
  private toast = inject(ToastService);

  cadastrado = output<Paciente>();
  cancelar = output<void>();

  hoje = hoje();
  nome = '';
  dataNascimento = '';
  cpf = '';
  cns = '';
  telefone = '';
  nomeMae = '';
  salvando = false;
  campos: CamposComErro = {};

  cpfComErro(): boolean {
    return preenchido(this.cpf) && !cpfValido(this.cpf);
  }

  cnsComErro(): boolean {
    return preenchido(this.cns) && !cnsValido(this.cns);
  }

  valido(): boolean {
    return preenchido(this.nome) && !!this.dataNascimento && this.dataNascimento <= this.hoje
      && (preenchido(this.cpf) || preenchido(this.cns)) && !this.cpfComErro() && !this.cnsComErro();
  }

  salvar(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.pacienteService.salvar({
      nome: this.nome, dataNascimento: this.dataNascimento, cpf: this.cpf || null, cns: this.cns || null,
      telefone: this.telefone || null, nomeMae: this.nomeMae.trim() || null, endereco: null, alergias: null,
    }).subscribe({
      next: (paciente) => this.cadastrado.emit(paciente),
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
