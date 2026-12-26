import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { CADASTROS, descricaoCadastro, descricaoCampo, descricaoValor } from '../../constantes/historico';
import { FiltroHistorico, ItemHistorico } from '../../model/historico';
import { ItemUsuario } from '../../model/usuario';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../templates/toast/toast.service';
import { textoErro } from '../../util/erros';
import { UsuarioService } from '../usuario/usuario.service';
import { HistoricoService } from './historico.service';

// Quem mudou o quê nos cadastros, do mais novo para o mais antigo; só o administrador vê
@Component({
  selector: 'app-historico',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './historico.component.html',
})
export class HistoricoComponent implements OnInit, OnDestroy {
  private historicoService = inject(HistoricoService);
  private usuarioService = inject(UsuarioService);
  private toast = inject(ToastService);

  cadastros = CADASTROS;
  descricaoCadastro = descricaoCadastro;
  descricaoCampo = descricaoCampo;
  descricaoValor = descricaoValor;

  itens: ItemHistorico[] = [];
  filtro: FiltroHistorico = this.semFiltro();
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = false;
  private esperaBusca?: ReturnType<typeof setTimeout>;
  private consulta?: Subscription;

  buscarUsuarios = (texto: string, pagina: number) => this.usuarioService.listar(pagina, 20, texto);
  rotuloUsuario = (u: ItemUsuario) => u.nome;

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    clearTimeout(this.esperaBusca);
    this.consulta?.unsubscribe();
  }

  // Espera o usuário parar de digitar
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.irParaPagina(0), 300);
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  limpar(): void {
    this.filtro = this.semFiltro();
    this.irParaPagina(0);
  }

  carregar(): void {
    clearTimeout(this.esperaBusca);
    // Trocou o filtro com outra consulta no ar: vale só a última
    this.consulta?.unsubscribe();
    this.carregando = true;
    this.consulta = this.historicoService.listar(this.pagina, this.tamanho, this.filtro).subscribe({
      next: (resposta) => {
        this.itens = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
      },
    });
  }

  private semFiltro(): FiltroHistorico {
    return { cadastro: '', busca: '', usuarioId: null, inicio: '', fim: '' };
  }
}
