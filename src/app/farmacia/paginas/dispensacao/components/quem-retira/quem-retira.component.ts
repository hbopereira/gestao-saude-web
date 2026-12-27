import { Component, inject, input } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { PacienteService } from '../../../../../paginas/paciente/paciente.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { documentoPaciente } from '../../util/documento-paciente';
import { ReceitaDigitada } from '../../util/receita-digitada';

// Medicamento controlado: quem está levando e a justificativa do prescritor
@Component({
  selector: 'app-quem-retira',
  imports: [FormsModule],
  templateUrl: './quem-retira.component.html',
})
export class QuemRetiraComponent {
  private pacienteService = inject(PacienteService);
  private toast = inject(ToastService);

  // Fica com a tela, que confere e envia; aqui só se preenche
  receita = input.required<ReceitaDigitada>();
  pacienteId = input<number | null>(null);

  // Preenche quem retira com os dados do cadastro
  usarPaciente(): void {
    const id = this.pacienteId()!;
    this.pacienteService.buscarResumo(id).subscribe({
      next: (p) => {
        // Só se ainda for o mesmo paciente na tela
        if (this.pacienteId() === id) {
          this.receita().compradorNome = p.nome;
          this.receita().compradorDocumento = documentoPaciente(p);
        }
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }
}
