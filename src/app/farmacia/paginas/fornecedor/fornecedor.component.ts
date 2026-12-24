import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Fornecedor } from '../../model/fornecedor';
import { AuthService } from '../../../seguranca/auth.service';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { cnpjValido, formatarCnpj, formatarTelefone, preenchido } from '../../../util/validacoes';
import { FornecedorService } from './fornecedor.service';
import { ErroCampoDirective } from '../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-fornecedor',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './fornecedor.component.html',
  styleUrl: './fornecedor.component.css',
})
export class FornecedorComponent implements OnInit {
  auth = inject(AuthService);
  private fornecedorService = inject(FornecedorService);
  private toast = inject(ToastService);

  formatarCnpj = formatarCnpj;
  formatarTelefone = formatarTelefone;

  fornecedores: Fornecedor[] = [];
  novoFornecedor: Fornecedor = this.fornecedorVazio();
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
    this.fornecedorService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.fornecedores = resposta.content;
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

  // Só marca o CNPJ como inválido depois que o usuário digitou algo
  cnpjComErro(): boolean {
    return preenchido(this.novoFornecedor.cnpj) && !cnpjValido(this.novoFornecedor.cnpj);
  }

  emailComErro(): boolean {
    const email = this.novoFornecedor.email?.trim();
    return !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  formValido(): boolean {
    return preenchido(this.novoFornecedor.razaoSocial) && cnpjValido(this.novoFornecedor.cnpj)
      && !this.emailComErro();
  }

  salvarFornecedor(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    // Campos opcionais vazios vão como nulo
    const f = this.novoFornecedor;
    const fornecedor: Fornecedor = {
      ...f,
      nomeFantasia: f.nomeFantasia?.trim() || null,
      telefone: f.telefone?.trim() || null,
      email: f.email?.trim() || null,
    };

    const requisicao = this.editandoId !== null
      ? this.fornecedorService.atualizar(this.editandoId, fornecedor)
      : this.fornecedorService.salvar(fornecedor);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.');
        this.salvando = false;
        this.novoFornecedorForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  editarFornecedor(fornecedor: Fornecedor): void {
    this.toast.limpar();
    this.editandoId = fornecedor.id!;
    this.campos = {};
    this.novoFornecedor = {
      ...fornecedor,
      cnpj: formatarCnpj(fornecedor.cnpj),
      nomeFantasia: fornecedor.nomeFantasia ?? '',
      telefone: formatarTelefone(fornecedor.telefone),
      email: fornecedor.email ?? '',
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novoFornecedorForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novoFornecedor = this.fornecedorVazio();
  }

  inativarFornecedor(fornecedor: Fornecedor): void {
    this.toast.limpar();
    this.fornecedorService.inativar(fornecedor.id!).subscribe({
      next: () => {
        this.toast.sucesso(`${fornecedor.razaoSocial} inativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarFornecedor(fornecedor: Fornecedor): void {
    this.toast.limpar();
    this.fornecedorService.atualizar(fornecedor.id!, { ...fornecedor, ativo: true }).subscribe({
      next: () => {
        this.toast.sucesso(`${fornecedor.razaoSocial} reativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private fornecedorVazio(): Fornecedor {
    return { razaoSocial: '', nomeFantasia: '', cnpj: '', telefone: '', email: '' };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
  }
}
