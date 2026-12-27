import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { Leito } from '../../../../model/internacao';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { ConfiguracaoInternacaoService } from '../../configuracao-internacao.service';

@Component({
  selector: 'app-cadastro-leitos',
  imports: [ErroCampoDirective, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './cadastro-leitos.component.html',
})
export class CadastroLeitosComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoInternacaoService);
  private toast = inject(ToastService);

  leitos = new ListaPaginada<Leito>((p, t) => this.configuracaoService.leitos(p, t), 10);
  leito: Leito = { setor: '', nome: '' };
  campos: CamposComErro = {};
  salvando = false;

  ngOnInit(): void {
    this.leitos.carregar();
  }

  valido(): boolean {
    return preenchido(this.leito.setor) && preenchido(this.leito.nome) && !this.salvando;
  }

  editar(leito: Leito): void {
    this.leito = { ...leito };
    this.campos = {};
  }

  // Depois de cadastrar, o setor continua no campo para o próximo leito
  salvar(): void {
    if (this.valido()) {
      const novo = !this.leito.id;
      this.gravar(this.leito, novo ? 'Leito cadastrado.' : 'Leito atualizado.', () => (this.leito = { setor: novo ? this.leito.setor : '', nome: '' }));
    }
  }

  mudarSituacao(leito: Leito): void {
    this.gravar({ ...leito, ativo: !leito.ativo }, leito.ativo ? `${leito.nome} inativado.` : `${leito.nome} ativado.`, () => {});
  }

  private gravar(leito: Leito, mensagem: string, depois: () => void): void {
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.configuracaoService.salvarLeito(leito).subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.salvando = false;
        depois();
        this.leitos.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        if (alteradoPorOutro(e)) {
          this.leitos.carregar();
        }
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
