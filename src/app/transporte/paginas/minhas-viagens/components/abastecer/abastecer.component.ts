import { Component, afterNextRender, output } from '@angular/core';
import { DecimalPipe, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { NovoAbastecimento } from '../../../../model/minhas-viagens';
import { CamposAbastecimento, lerAbastecimento } from '../../../../util/abastecimento';

// O motorista copia da bomba e do painel
@Component({
  selector: 'app-abastecer',
  imports: [DecimalPipe, FormsModule, NgIf],
  templateUrl: './abastecer.component.html',
})
export class AbastecerComponent {
  registrado = output<NovoAbastecimento>();
  fechado = output<void>();

  dados: CamposAbastecimento = { km: null, litros: null, valor: null };
  ler = lerAbastecimento;

  constructor() {
    afterNextRender(() => document.getElementById('kmAbastecimento')?.focus({ preventScroll: true }));
  }

  registrar(): void {
    const lido = this.ler(this.dados);
    if (lido) {
      this.registrado.emit(lido);
    }
  }
}
