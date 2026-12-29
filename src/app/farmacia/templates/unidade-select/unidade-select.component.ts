import { Component, computed, effect, inject, input, model, signal } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AuthService } from '../../../seguranca/auth.service';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { nomeUnidade } from '../../../util/unidade';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { UnidadeSaudeService } from '../../paginas/unidade-saude/unidade-saude.service';

// Escolha da unidade de saúde, igual em toda a farmácia
@Component({
  selector: 'app-unidade-select',
  imports: [BuscaSelectComponent, FormsModule, NgIf],
  templateUrl: './unidade-select.component.html',
})
export class UnidadeSelectComponent {
  private auth = inject(AuthService);
  private unidadeSaudeService = inject(UnidadeSaudeService);

  unidadeId = model.required<number | null>();
  inputId = input('unidade');
  placeholder = input('Digite o nome ou CNES');
  // A inativa ainda pode ter estoque e movimento para consultar
  comInativas = input(false);
  // A tela mexe no estoque desta unidade: quem é de uma só não escolhe outra
  movimenta = input(false);
  // Falso em compra e dispensação, que a farmácia satélite não faz
  satelites = input(true);

  // Quem tem satélites na própria unidade ainda escolhe entre ela e as satélites
  private soUma = computed(() => !this.satelites() || !this.auth.satelites.length);
  travada = computed(() => this.movimenta() && this.soUma() && this.unidadeId() !== null && this.unidadeId() === this.auth.unidadeSaudeId);
  conhecida = signal<UnidadeSaudeResumo | null>(null);

  buscar = (texto: string, pagina: number) =>
    this.unidadeSaudeService.listarResumos(pagina, 20, texto, this.comInativas() ? undefined : true, {
      ...(!this.satelites() && { satelites: false }),
      ...(this.movimenta() && this.auth.unidadeSaudeId !== null && { daUnidade: this.auth.unidadeSaudeId }),
    });
  rotulo = (u: UnidadeSaudeResumo) => nomeUnidade(u);

  constructor() {
    // A do usuário já vem escolhida pela tela, sem passar pela busca: falta o nome dela
    effect((limpar) => {
      const id = this.unidadeId();
      if (id !== null && id === this.auth.unidadeSaudeId) {
        const consulta = this.unidadeSaudeService.buscarPropria(id).subscribe({
          next: (unidade) => this.conhecida.set(unidade),
          // Sem o nome a tela ainda funciona, e o aviso da API aparece ao salvar
          error: () => undefined,
        });
        limpar(() => consulta.unsubscribe());
      }
    });
  }
}
