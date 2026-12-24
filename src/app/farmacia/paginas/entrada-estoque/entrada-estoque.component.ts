import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { EntradaEstoque } from '../../model/entrada-estoque';
import { Fornecedor } from '../../model/fornecedor';
import { Lote } from '../../model/lote';
import { Produto } from '../../model/produto';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { cnpjValido, inteiroPositivo, limparCnpj, preenchido } from '../../../util/validacoes';
import { FornecedorService } from '../fornecedor/fornecedor.service';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { EntradaEstoqueService } from './entrada-estoque.service';

interface NovaEntrada {
  produtoId: number | null;
  unidadeSaudeId: number | null;
  fornecedorId: number | null;
  numeroLote: string;
  validade: string;
  quantidade: number | null;
  // Opcionais, exigidos só no envio à BNAFAR
  valorUnitario: number | null;
  cnpjFabricante: string;
}

@Component({
  selector: 'app-entrada-estoque',
  imports: [
    BuscaSelectComponent, DatePipe, EstornoComponent, FormsModule, MascaraDirective, NgFor, NgIf,
    PaginacaoComponent, RouterLink, TabelaCartoesDirective,
  ],
  templateUrl: './entrada-estoque.component.html',
})
export class EntradaEstoqueComponent implements OnInit {
  private entradaService = inject(EntradaEstoqueService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private fornecedorService = inject(FornecedorService);
  private toast = inject(ToastService);

  // Campos de seleção: buscam no servidor, 20 por página, só cadastros ativos
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto, true);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  rotuloProduto = (p: Produto) => this.nomeProduto(p);
  rotuloUnidade = (u: UnidadeSaude) => u.nome;
  buscarFornecedores = (texto: string, pagina: number) => this.fornecedorService.listar(pagina, 20, texto, true);
  rotuloFornecedor = (f: Fornecedor) => f.razaoSocial;

  entradas: EntradaEstoque[] = [];
  novaEntrada: NovaEntrada = this.entradaVazia();
  hoje = new Date().toLocaleDateString('sv-SE'); // yyyy-MM-dd, para o campo de data

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;
  salvando = false;

  // Entrada escolhida para estorno; com ela preenchida, a janela de confirmação aparece
  estornando: EntradaEstoque | null = null;
  salvandoEstorno = false;
  erroEstorno = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.entradaService.listar(this.pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.entradas = resposta.content;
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
    const e = this.novaEntrada;
    return !!e.produtoId && !!e.unidadeSaudeId && !!e.fornecedorId && preenchido(e.numeroLote)
      && !!e.validade && inteiroPositivo(e.quantidade) && (e.valorUnitario === null || e.valorUnitario > 0)
      && !this.cnpjComErro();
  }

  cnpjComErro(): boolean {
    return preenchido(this.novaEntrada.cnpjFabricante) && !cnpjValido(this.novaEntrada.cnpjFabricante);
  }

  salvarEntrada(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();

    const e = this.novaEntrada;
    const entrada: EntradaEstoque = {
      lote: {
        produto: { id: e.produtoId! },
        unidadeSaude: { id: e.unidadeSaudeId! },
        numero: e.numeroLote.trim(),
        validade: e.validade,
        cnpjFabricante: limparCnpj(e.cnpjFabricante) || null,
      },
      fornecedor: { id: e.fornecedorId! },
      quantidade: e.quantidade!,
      valorUnitario: e.valorUnitario,
    };

    this.entradaService.salvar(entrada).subscribe({
      next: (salva) => {
        this.toast.sucesso(`Entrada registrada. Saldo do lote ${salva.lote.numero}: ${salva.lote.quantidade}.`);
        this.salvando = false;
        // Mantém unidade e fornecedor, que costumam se repetir na mesma nota
        this.novaEntrada = { ...this.entradaVazia(), unidadeSaudeId: e.unidadeSaudeId, fornecedorId: e.fornecedorId };
        this.pagina = 0;
        this.carregar();
      },
      error: (erro: HttpErrorResponse) => {
        this.mostrarErro(erro);
        this.salvando = false;
      },
    });
  }

  abrirEstorno(entrada: EntradaEstoque): void {
    this.toast.limpar();
    this.erroEstorno = '';
    this.estornando = entrada;
  }

  descricaoEstorno(e: EntradaEstoque): string {
    return `${e.quantidade} de ${this.nomeProduto(e.lote.produto)}, lote ${e.lote.numero}. A quantidade sai do saldo do lote.`;
  }

  confirmarEstorno(motivo: string): void {
    this.salvandoEstorno = true;
    this.erroEstorno = '';
    this.entradaService.estornar(this.estornando!.id!, motivo).subscribe({
      next: (estornada) => {
        const lote = estornada.lote as Lote;
        this.toast.sucesso(`Entrada estornada. Saldo do lote ${lote.numero}: ${lote.quantidade}.`);
        this.salvandoEstorno = false;
        this.estornando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroEstorno = this.textoErro(e);
        this.salvandoEstorno = false;
      },
    });
  }

  nomeProduto(produto: Produto | { id: number }): string {
    const p = produto as Produto;
    return [p.nome, p.concentracao].filter(Boolean).join(' ');
  }

  private entradaVazia(): NovaEntrada {
    return {
      produtoId: null, unidadeSaudeId: null, fornecedorId: null, numeroLote: '', validade: '', quantidade: null,
      valorUnitario: null, cnpjFabricante: '',
    };
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(this.textoErro(e));
  }

  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
