import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CADASTROS, descricaoCadastro, descricaoCampo, descricaoValor } from './constantes/historico';
import { FiltroHistorico, ItemHistorico } from './model/historico';
import { ItemUsuario } from '../../model/usuario';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../templates/toast/toast.service';
import { ListaPaginada } from '../../util/lista-paginada';
import { UsuarioService } from '../usuario/usuario.service';
import { HistoricoService } from './historico.service';

// Quem mudou o quê nos cadastros, viagens, atendimentos e configurações, do mais novo para o mais antigo; só o administrador vê
@Component({
  selector: 'app-historico',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './historico.component.html',
})
export class HistoricoComponent implements OnInit {
  private historicoService = inject(HistoricoService);
  private usuarioService = inject(UsuarioService);
  private toast = inject(ToastService);

  cadastros = CADASTROS;
  descricaoCadastro = descricaoCadastro;
  descricaoCampo = descricaoCampo;
  descricaoValor = descricaoValor;

  alteracoes = new ListaPaginada<ItemHistorico>((pagina, tamanho) =>
    this.historicoService.listar(pagina, tamanho, this.filtro), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  filtro: FiltroHistorico = this.semFiltro();

  // A API não guarda o valor da senha nem dos textos clínicos
  semValor = (i: ItemHistorico) => i.anterior === null && i.novo === null;

  buscarUsuarios = (texto: string, pagina: number) => this.usuarioService.listar(pagina, 20, texto);
  rotuloUsuario = (u: ItemUsuario) => u.nome;

  ngOnInit(): void {
    this.alteracoes.carregar();
  }

  limpar(): void {
    this.filtro = this.semFiltro();
    this.alteracoes.ir(0);
  }

  private semFiltro(): FiltroHistorico {
    return { cadastro: '', busca: '', usuarioId: null, inicio: '', fim: '' };
  }
}
