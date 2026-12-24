import { Component, DestroyRef, OnChanges, inject, input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { racas } from '../../../../constantes/dados-sus';
import { Municipio } from '../../../../model/municipio';
import { DadosSus } from '../../../../model/paciente';
import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro } from '../../../../util/erros';
import { MunicipioService } from '../../municipio.service';

// Os campos que o SUS pede no faturamento. Escreve direto no objeto recebido
@Component({
  selector: 'app-dados-sus',
  imports: [BuscaSelectComponent, ErroCampoDirective, FormsModule, NgFor, NgIf],
  templateUrl: './dados-sus.component.html',
})
export class DadosSusComponent implements OnChanges {
  private municipioService = inject(MunicipioService);
  private destroyRef = inject(DestroyRef);

  dados = input.required<DadosSus>();
  campos = input<CamposComErro>({});

  racas = racas();
  daqui: Municipio = { id: 4108551, nome: 'Godoy Moreira', uf: 'PR' };
  municipio: Municipio | null = null;
  // O campo só aparece depois de saber o nome do município gravado
  pronto = true;

  buscarMunicipios = (texto: string, pagina: number) => this.municipioService.listar(texto, pagina);
  rotuloMunicipio = (m: Municipio) => `${m.nome}/${m.uf}`;

  ngOnChanges(): void {
    const id = this.dados().municipioId;
    if (!id || id === this.municipio?.id) {
      return;
    }
    if (id === this.daqui.id) {
      this.municipio = this.daqui;
      return;
    }
    this.pronto = false;
    this.municipioService.buscarPorId(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (m) => {
        // A pessoa pode ter aberto outro paciente enquanto carregava
        if (this.dados().municipioId === m.id) {
          this.municipio = m;
          this.pronto = true;
        }
      },
      error: () => (this.pronto = true),
    });
  }

  moraAqui(): void {
    this.municipio = this.daqui;
    this.dados().municipioId = this.daqui.id;
  }
}
