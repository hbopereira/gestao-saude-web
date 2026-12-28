import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { FornecedorResumo } from '../../model/fornecedor';
import { NotaFiscal } from './model/nota-fiscal';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
import { FornecedorService } from '../fornecedor/fornecedor.service';
import { EstornarNotaComponent } from './components/estornar-nota/estornar-nota.component';
import { ItensLancadosComponent } from './components/itens-lancados/itens-lancados.component';
import { LancarNotaComponent } from './components/lancar-nota/lancar-nota.component';
import { NotaFiscalService } from './nota-fiscal.service';
import { AuthService } from '../../../seguranca/auth.service';

@Component({
  selector: 'app-nota-fiscal',
  imports: [
    BuscaSelectComponent, CurrencyPipe, DatePipe, EstornarNotaComponent, FormsModule, ItensLancadosComponent,
    LancarNotaComponent, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './nota-fiscal.component.html',
})
export class NotaFiscalComponent implements OnInit {
  auth = inject(AuthService);
  private notaService = inject(NotaFiscalService);
  private fornecedorService = inject(FornecedorService);
  private toast = inject(ToastService);

  // No filtro entram também os inativos, que podem ter notas antigas
  buscarTodosFornecedores = (texto: string, pagina: number) => this.fornecedorService.listarResumos(pagina, 20, texto);
  rotuloFornecedor = (f: FornecedorResumo) => f.razaoSocial;

  notas = new ListaPaginada<NotaFiscal>((pagina, tamanho) => {
    this.abertaId = null;
    return this.notaService.listar(pagina, tamanho, this.filtroFornecedorId, this.filtroNumero);
  }, { aoFalhar: (erro) => this.toast.erro(erro) });
  filtroFornecedorId: number | null = null;
  filtroNumero = '';

  // Nota com os itens abertos na tabela
  abertaId: number | null = null;
  estornando: NotaFiscal | null = null;

  ngOnInit(): void {
    this.notas.carregar();
  }

  alternarItens(nota: NotaFiscal): void {
    this.abertaId = this.abertaId === nota.id ? null : nota.id;
  }

  abrirEstorno(nota: NotaFiscal): void {
    this.toast.limpar();
    this.estornando = nota;
  }

  estornou(): void {
    this.estornando = null;
    this.notas.carregar();
  }
}
