import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { TipoExame } from '../../../../model/exame';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { ExameService } from '../../../exame/exame.service';

// A lista que o médico vê ao pedir um exame
@Component({
  selector: 'app-cadastro-exames',
  imports: [ErroCampoDirective, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './cadastro-exames.component.html',
})
export class CadastroExamesComponent implements OnInit {
  private exameService = inject(ExameService);
  private toast = inject(ToastService);

  tipos = new ListaPaginada<TipoExame>((p, t) => this.exameService.tipos(p, t), 10);
  tipo: TipoExame = { nome: '' };
  campos: CamposComErro = {};
  salvando = false;

  ngOnInit(): void {
    this.tipos.carregar();
  }

  valido(): boolean {
    return preenchido(this.tipo.nome) && !this.salvando;
  }

  editar(tipo: TipoExame): void {
    this.tipo = { ...tipo };
    this.campos = {};
  }

  salvar(): void {
    if (this.valido()) {
      this.gravar(this.tipo, this.tipo.id ? 'Exame atualizado.' : 'Exame adicionado à lista.', () => (this.tipo = { nome: '' }));
    }
  }

  mudarSituacao(tipo: TipoExame): void {
    this.gravar({ ...tipo, ativo: !tipo.ativo }, tipo.ativo ? `${tipo.nome} saiu da lista do médico.` : `${tipo.nome} voltou para a lista.`, () => {});
  }

  private gravar(tipo: TipoExame, mensagem: string, depois: () => void): void {
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.exameService.salvarTipo(tipo).subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.salvando = false;
        depois();
        this.tipos.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        if (alteradoPorOutro(e)) {
          this.tipos.carregar();
        }
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
