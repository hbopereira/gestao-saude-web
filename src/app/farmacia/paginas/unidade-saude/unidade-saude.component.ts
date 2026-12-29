import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { TIPOS_UNIDADE } from './constantes/tipos-unidade';
import { UnidadeSaude, UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { MascaraDirective } from '../../../diretivas/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
import { preenchido } from '../../../util/validacoes';
import { UnidadeSaudeService } from './unidade-saude.service';
import { ErroCampoDirective } from '../../../diretivas/erro-campo/erro-campo.directive';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-unidade-saude',
  imports: [BuscaSelectComponent, ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './unidade-saude.component.html',
  styleUrl: './unidade-saude.component.css',
})
export class UnidadeSaudeComponent implements OnInit {
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  tipos = TIPOS_UNIDADE;

  // Uma satélite não fica dentro de outra
  buscarPrincipais = (texto: string, pagina: number) =>
    this.unidadeSaudeService.listarResumos(pagina, 20, texto, true, { satelites: false });
  rotuloPrincipal = (u: UnidadeSaudeResumo) => u.nome;
  principalConhecida: UnidadeSaudeResumo | null = null;

  unidades = new ListaPaginada<UnidadeSaude>((pagina, tamanho) =>
    this.unidadeSaudeService.listar(pagina, tamanho, this.busca), { aoFalhar: (erro) => this.toast.erro(erro) });
  novaUnidade: UnidadeSaude = this.unidadeVazia();
  editandoId: number | null = null;

  salvando = false;
  campos: CamposComErro = {};

  busca = '';

  ngOnInit(): void {
    this.unidades.carregar();
  }

  satelite(): boolean {
    return this.novaUnidade.tipo === 'SATELITE';
  }

  // CNES é opcional, mas se informado precisa ter 7 dígitos
  cnesValido(): boolean {
    const cnes = this.novaUnidade.cnes?.trim();
    return !cnes || /^\d{7}$/.test(cnes);
  }

  formValido(): boolean {
    const u = this.novaUnidade;
    return preenchido(u.nome) && !!u.tipo && preenchido(u.endereco)
      && (this.satelite() ? !!u.principalId : this.cnesValido());
  }

  salvarUnidade(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    // A satélite usa o CNES da unidade em que fica
    const unidade = {
      ...this.novaUnidade,
      cnes: this.satelite() ? null : this.novaUnidade.cnes?.trim() || null,
      principalId: this.satelite() ? this.novaUnidade.principalId : null,
    };

    const requisicao = this.editandoId !== null
      ? this.unidadeSaudeService.atualizar(this.editandoId, unidade)
      : this.unidadeSaudeService.salvar(unidade);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Unidade atualizada.' : 'Unidade cadastrada.');
        this.salvando = false;
        this.novaUnidadeForm();
        this.unidades.carregar();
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
    this.principalConhecida = unidade.principalId ? { id: unidade.principalId, nome: unidade.principalNome ?? '' } : null;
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
        this.unidades.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarUnidade(unidade: UnidadeSaude): void {
    this.toast.limpar();
    this.unidadeSaudeService.atualizar(unidade.id!, { ...unidade, ativo: true }).subscribe({
      next: () => {
        this.toast.sucesso(`${unidade.nome} reativada.`);
        this.unidades.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  descricaoTipo(valor: string): string {
    return this.tipos.find((t) => t.valor === valor)?.descricao ?? valor;
  }

  private unidadeVazia(): UnidadeSaude {
    return { nome: '', cnes: '', tipo: '', endereco: '', principalId: null };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
    if (alteradoPorOutro(e)) {
      this.unidades.carregar();
    }
  }
}
