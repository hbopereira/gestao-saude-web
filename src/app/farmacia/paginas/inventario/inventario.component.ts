import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { STATUS_INVENTARIO } from './constantes/status-inventario';
import { Inventario } from './model/inventario';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { ListaPaginada } from '../../../util/lista-paginada';
import { ContagemInventarioComponent } from './components/contagem-inventario/contagem-inventario.component';
import { InventarioService } from './inventario.service';
import { UnidadeSelectComponent } from '../../templates/unidade-select/unidade-select.component';
import { AuthService } from '../../../seguranca/auth.service';

@Component({
  selector: 'app-inventario',
  imports: [
    ContagemInventarioComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective,
    UnidadeSelectComponent,
  ],
  templateUrl: './inventario.component.html',
})
export class InventarioComponent implements OnInit {
  auth = inject(AuthService);
  private inventarioService = inject(InventarioService);
  private toast = inject(ToastService);


  inventarios = new ListaPaginada<Inventario>((pagina, tamanho) =>
    this.inventarioService.listar(pagina, tamanho), { aoFalhar: (erro) => this.toast.erro(erro) });
  unidadeSaudeId = this.auth.unidadeSaudeId;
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
        this.unidadeSaudeId = this.auth.unidadeSaudeId;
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
