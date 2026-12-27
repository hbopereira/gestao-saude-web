import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { MascaraDirective } from '../../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../../../util/erros';
import { preenchido } from '../../../../util/validacoes';
import { registrosSus } from '../../../constantes/faturamento';
import { Procedimento, Registro } from '../../../model/faturamento';
import { formatarProcedimento } from '../../../util/faturamento';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { FaturamentoService } from '../faturamento.service';

// Só os procedimentos que o hospital usa, copiados da tabela do SUS
@Component({
  selector: 'app-procedimento',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, RouterLink, TabelaCartoesDirective],
  templateUrl: './procedimento.component.html',
})
export class ProcedimentoComponent implements OnInit, OnDestroy {
  private faturamentoService = inject(FaturamentoService);
  private toast = inject(ToastService);

  registros = registrosSus();
  formatarProcedimento = formatarProcedimento;
  busca = '';
  novo: Procedimento = this.vazio();
  salvando = false;
  campos: CamposComErro = {};
  lista = new ListaPaginada<Procedimento>((pagina, tamanho) => this.faturamentoService.procedimentos(pagina, tamanho, this.busca), 20);

  private espera?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.lista.carregar();
  }

  ngOnDestroy(): void {
    clearTimeout(this.espera);
    this.lista.parar();
  }

  buscar(): void {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => this.lista.ir(0), 300);
  }

  descricao(registro: Registro): string {
    return this.registros.find((r) => r.valor === registro)!.descricao;
  }

  valido(): boolean {
    return this.novo.codigo.replace(/\D/g, '').length === 10 && preenchido(this.novo.nome);
  }

  salvar(): void {
    if (this.valido()) {
      this.gravar(this.novo, this.novo.id ? 'Procedimento atualizado.' : 'Procedimento cadastrado.', () => this.limpar());
    }
  }

  editar(p: Procedimento): void {
    this.campos = {};
    this.novo = { ...p, codigo: formatarProcedimento(p.codigo) };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  limpar(): void {
    this.campos = {};
    this.novo = this.vazio();
  }

  mudarSituacao(p: Procedimento): void {
    this.gravar({ ...p, ativo: !p.ativo }, `${p.nome} ${p.ativo ? 'inativado' : 'reativado'}.`);
  }

  private gravar(p: Procedimento, mensagem: string, depois?: () => void): void {
    if (this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.faturamentoService.salvarProcedimento(p).subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.salvando = false;
        depois?.();
        this.lista.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        if (alteradoPorOutro(e)) {
          this.lista.carregar();
        }
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  private vazio(): Procedimento {
    return { codigo: '', nome: '', registro: 'AIH' };
  }
}
