import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { STATUS_INVENTARIO } from '../../constantes/status-inventario';
import { Inventario } from '../../model/inventario';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { ListaPaginada } from '../../../util/lista-paginada';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { ContagemInventarioComponent } from './components/contagem-inventario/contagem-inventario.component';
import { InventarioService } from './inventario.service';

@Component({
  selector: 'app-inventario',
  imports: [
    BuscaSelectComponent, ContagemInventarioComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent,
    TabelaCartoesDirective,
  ],
  templateUrl: './inventario.component.html',
})
export class InventarioComponent implements OnInit {
  private inventarioService = inject(InventarioService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Inclui inativas, que ainda podem ter estoque para contar
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto);
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;

  inventarios = new ListaPaginada<Inventario>((pagina, tamanho) =>
    this.inventarioService.listar(pagina, tamanho), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  unidadeSaudeId: number | null = null;
  salvando = false;

  // Inventário escolhido, com a contagem na tela
  atual: Inventario | null = null;

  ngOnInit(): void {
    this.inventarios.carregar();
  }

  abrir(): void {
    if (!this.unidadeSaudeId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.abrir(this.unidadeSaudeId).subscribe({
      next: (inventario) => {
        this.salvando = false;
        this.unidadeSaudeId = null;
        this.escolher(inventario);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  escolher(inventario: Inventario): void {
    this.toast.limpar();
    this.atual = inventario;
  }

  voltar(): void {
    this.atual = null;
    this.toast.limpar();
    this.inventarios.ir(0);
  }

  status(valor: string) {
    return STATUS_INVENTARIO.find((s) => s.valor === valor);
  }
}
