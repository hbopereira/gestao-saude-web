import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { COMPONENTES_BNAFAR } from '../../constantes/componentes-bnafar';
import { LISTAS_CONTROLE, PRAZOS_RECEITA } from '../../constantes/controlados';
import { FORMAS_FARMACEUTICAS } from '../../constantes/formas-farmaceuticas';
import { Produto } from '../../model/produto';
import { ProdutoService } from './produto.service';
import { AuthService } from '../../../seguranca/auth.service';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ErroCampoDirective } from '../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-produto',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './produto.component.html',
  styleUrl: './produto.component.css',
})
export class ProdutoComponent implements OnInit {
  auth = inject(AuthService);
  private produtoService = inject(ProdutoService);
  private toast = inject(ToastService);

  formas = FORMAS_FARMACEUTICAS;
  listas = LISTAS_CONTROLE;

  // Só algumas listas têm medicamento com prazo próprio
  prazoDaLista() {
    return PRAZOS_RECEITA.find((p) => p.lista === this.novoProduto.listaControle);
  }
  componentes = COMPONENTES_BNAFAR;

  produtos: Produto[] = [];
  novoProduto: Produto = this.produtoVazio();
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
    this.produtoService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.produtos = resposta.content;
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

  formValido(): boolean {
    const p = this.novoProduto;
    const estoqueValido = Number.isInteger(p.estoqueMinimo) && p.estoqueMinimo! >= 0;
    const basicoValido = !!p.tipo && this.preenchido(p.nome) && estoqueValido && this.catmatValido();

    if (p.tipo === 'MEDICAMENTO') {
      return basicoValido && this.preenchido(p.principioAtivo) && this.preenchido(p.concentracao)
        && !!p.formaFarmaceutica;
    }
    return basicoValido;
  }

  // Opcional; quando informado, segue o formato do catálogo federal
  catmatValido(): boolean {
    const codigo = this.novoProduto.codigoCatmat?.trim();
    return !codigo || /^BR\d{7}(U\d{4})?$/i.test(codigo);
  }

  salvarProduto(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    const p = this.novoProduto;
    const produto = {
      ...p,
      listaControle: p.listaControle || null,
      prazoReceita: p.prazoReceita && p.prazoReceita === this.prazoDaLista()?.valor ? p.prazoReceita : null,
      codigoCatmat: p.codigoCatmat?.trim().toUpperCase() || null,
      componenteBnafar: p.componenteBnafar || null,
    };
    // Insumo não tem dados de medicamento
    if (produto.tipo === 'INSUMO') {
      produto.principioAtivo = null;
      produto.concentracao = null;
      produto.formaFarmaceutica = null;
      produto.listaControle = null;
      produto.prazoReceita = null;
    }

    const requisicao = this.editandoId !== null
      ? this.produtoService.atualizar(this.editandoId, produto)
      : this.produtoService.salvar(produto);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Produto atualizado.' : 'Produto cadastrado.');
        this.salvando = false;
        this.novoProdutoForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  editarProduto(produto: Produto): void {
    this.toast.limpar();
    this.editandoId = produto.id!;
    this.campos = {};
    this.novoProduto = {
      ...produto,
      principioAtivo: produto.principioAtivo ?? '',
      concentracao: produto.concentracao ?? '',
      formaFarmaceutica: produto.formaFarmaceutica ?? '',
      listaControle: produto.listaControle ?? '',
      prazoReceita: produto.prazoReceita ?? '',
      codigoCatmat: produto.codigoCatmat ?? '',
      componenteBnafar: produto.componenteBnafar ?? '',
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novoProdutoForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novoProduto = this.produtoVazio();
  }

  inativarProduto(produto: Produto): void {
    this.toast.limpar();
    this.produtoService.inativar(produto.id!).subscribe({
      next: () => {
        this.toast.sucesso(`${produto.nome} inativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarProduto(produto: Produto): void {
    this.toast.limpar();
    this.produtoService.atualizar(produto.id!, { ...produto, ativo: true }).subscribe({
      next: () => {
        this.toast.sucesso(`${produto.nome} reativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  descricaoForma(valor: string | null): string {
    return this.formas.find((f) => f.valor === valor)?.descricao ?? '-';
  }

  private produtoVazio(): Produto {
    return {
      tipo: '',
      nome: '',
      principioAtivo: '',
      concentracao: '',
      formaFarmaceutica: '',
      listaControle: '',
      prazoReceita: '',
      codigoCatmat: '',
      componenteBnafar: '',
      estoqueMinimo: null,
    };
  }

  private preenchido(texto: string | null): boolean {
    return !!texto && texto.trim().length > 0;
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
  }
}
