import { Component, inject, input, output } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { textoErro } from '../../../../../util/erros';
import { agora } from '../../../../../util/validacoes';
import { MotoristaResumo } from '../../../../model/transporte';
import { CamposAbastecimento, lerAbastecimento } from '../../../../util/abastecimento';
import { MotoristaService } from '../../../motorista/motorista.service';
import { DiarioBordoService } from '../../diario-bordo.service';

// Para quando o motorista não registrou pelo celular
@Component({
  selector: 'app-registrar-abastecimento',
  imports: [BuscaSelectComponent, FormsModule, JanelaComponent, NgIf],
  templateUrl: './registrar-abastecimento.component.html',
})
export class RegistrarAbastecimentoComponent {
  private service = inject(DiarioBordoService);
  private motoristaService = inject(MotoristaService);

  veiculoId = input.required<number>();
  registrado = output<void>();
  fechado = output<void>();

  motoristaId: number | null = null;
  quando = agora();
  limite = agora();
  dados: CamposAbastecimento = { km: null, litros: null, valor: null };
  salvando = false;
  erro = '';

  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listarResumos(pagina, 20, texto);
  rotuloMotorista = (m: MotoristaResumo) => m.nome;

  valido(): boolean {
    return !!this.motoristaId && !!this.quando && !!lerAbastecimento(this.dados) && !this.salvando;
  }

  salvar(): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.service.abastecer({
      veiculoId: this.veiculoId(), motoristaId: this.motoristaId!, quando: this.quando, ...lerAbastecimento(this.dados)!,
    }).subscribe({
      next: () => this.registrado.emit(),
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
