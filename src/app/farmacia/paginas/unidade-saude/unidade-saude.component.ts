import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { TIPOS_UNIDADE } from '../../constantes/tipos-unidade';
import { UnidadeSaude } from '../../model/unidade-saude';
import { AuthService } from '../../../seguranca/auth.service';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { preenchido } from '../../../util/validacoes';
import { UnidadeSaudeService } from './unidade-saude.service';
import { ErroCampoDirective } from '../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-unidade-saude',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './unidade-saude.component.html',
  styleUrl: './unidade-saude.component.css',
})
export class UnidadeSaudeComponent implements OnInit {
  auth = inject(AuthService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  tipos = TIPOS_UNIDADE;

  unidades: UnidadeSaude[] = [];
  novaUnidade: UnidadeSaude = this.unidadeVazia();
  editandoId: number | null = null;

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;
  salvando = false;
  campos: CamposComErro = {};

  busca = '';
  private esperaBusca?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.carregar();
  }

  // Espera o usuário parar de digitar e volta para a primeira página
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => {
      this.pagina = 0;
      this.carregar();
    }, 300);
  }

  carregar(): void {
    this.carregando = true;
    this.unidadeSaudeService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.unidades = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  // CNES é opcional, mas se informado precisa ter 7 dígitos
  cnesValido(): boolean {
    const cnes = this.novaUnidade.cnes?.trim();
    return !cnes || /^\d{7}$/.test(cnes);
  }

  formValido(): boolean {
    const u = this.novaUnidade;
    return preenchido(u.nome) && !!u.tipo && preenchido(u.endereco) && this.cnesValido();
  }

  salvarUnidade(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    const unidade = { ...this.novaUnidade, cnes: this.novaUnidade.cnes?.trim() || null };

    const requisicao = this.editandoId !== null
      ? this.unidadeSaudeService.atualizar(this.editandoId, unidade)
      : this.unidadeSaudeService.salvar(unidade);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Unidade atualizada.' : 'Unidade cadastrada.');
        this.salvando = false;
        this.novaUnidadeForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  editarUnidade(unidade: UnidadeSaude): void {
    this.toast.limpar();
    this.editandoId = unidade.id!;
    this.campos = {};
    this.novaUnidade = { ...unidade, cnes: unidade.cnes ?? '' };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novaUnidadeForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novaUnidade = this.unidadeVazia();
  }

  inativarUnidade(unidade: UnidadeSaude): void {
    this.toast.limpar();
    this.unidadeSaudeService.inativar(unidade.id!).subscribe({
      next: () => {
        this.toast.sucesso(`${unidade.nome} inativada.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarUnidade(unidade: UnidadeSaude): void {
    this.toast.limpar();
    this.unidadeSaudeService.atualizar(unidade.id!, { ...unidade, ativo: true }).subscribe({
      next: () => {
        this.toast.sucesso(`${unidade.nome} reativada.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  descricaoTipo(valor: string): string {
    return this.tipos.find((t) => t.valor === valor)?.descricao ?? valor;
  }

  private unidadeVazia(): UnidadeSaude {
    return { nome: '', cnes: '', tipo: '', endereco: '' };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
  }
}
