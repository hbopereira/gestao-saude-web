import { Component, Injector, afterNextRender, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { RELATORIOS, TipoRelatorio } from '../../constantes/relatorios';
import { Produto } from '../../model/produto';
import { FiltroRelatorio, Relatorio } from '../../../model/relatorio';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { baixarArquivo } from '../../../util/arquivos';
import { hoje } from '../../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { RelatorioService } from './relatorio.service';

@Component({
  selector: 'app-relatorio',
  imports: [BuscaSelectComponent, FolhaRelatorioComponent, FormsModule, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './relatorio.component.html',
})
export class RelatorioComponent {
  private injector = inject(Injector);
  private relatorioService = inject(RelatorioService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Inclui inativos, que ainda podem ter movimento no período
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto);
  rotuloProduto = (p: Produto) =>
    [p.nome, p.concentracao, p.listaControle ? `(${p.listaControle})` : ''].filter(Boolean).join(' ');
  rotuloUnidade = (u: UnidadeSaude) => u.nome;

  relatorios = RELATORIOS;
  tipo: TipoRelatorio = RELATORIOS[0];
  // Do primeiro dia do mês até hoje
  inicio = hoje().substring(0, 8) + '01';
  fim = hoje();
  hoje = hoje();
  unidadeSaudeId: number | null = null;
  produtoId: number | null = null;

  // Página que está na tela
  relatorio: Relatorio | null = null;
  tamanho = 50;
  // Relatório inteiro, buscado só para imprimir
  completo: Relatorio | null = null;
  // O Excel sai com os filtros do relatório que está na tela
  private filtroGerado: FiltroRelatorio | null = null;
  private consulta?: Subscription;

  carregando = false;
  baixando = false;
  preparando = false;

  // O que está na tela deixa de valer quando um filtro muda
  mudarFiltro(): void {
    this.consulta?.unsubscribe();
    this.carregando = false;
    this.preparando = false;
    this.relatorio = null;
    this.completo = null;
    this.toast.limpar();
  }

  mudarTipo(): void {
    this.mudarFiltro();
    if (this.tipo.data !== 'VALIDADE' && this.fim > this.hoje) {
      this.fim = this.hoje;
    }
    if (this.tipo.produto === 'NAO') {
      this.produtoId = null;
    }
  }

  formValido(): boolean {
    const t = this.tipo;
    return !!this.fim && (t.data === 'VALIDADE' || this.fim <= this.hoje)
      && (t.data !== 'PERIODO' || (!!this.inicio && this.inicio <= this.fim))
      && (!t.exigeUnidade || !!this.unidadeSaudeId)
      && (t.produto !== 'OBRIGATORIO' || !!this.produtoId);
  }

  gerar(): void {
    if (!this.formValido()) {
      return;
    }
    this.mudarFiltro();
    const filtro: FiltroRelatorio = {
      tipo: this.tipo.valor,
      inicio: this.tipo.data === 'PERIODO' ? this.inicio : null,
      fim: this.fim,
      unidadeSaudeId: this.unidadeSaudeId,
      produtoId: this.produtoId,
    };
    this.filtroGerado = filtro;
    this.irParaPagina(0);
  }

  // Sempre com os filtros do relatório que está na tela
  irParaPagina(pagina: number): void {
    this.consulta?.unsubscribe();
    this.preparando = false;
    this.completo = null;
    this.toast.limpar();
    this.carregando = true;
    this.consulta = this.relatorioService.pagina(this.filtroGerado!, pagina, this.tamanho).subscribe({
      next: (relatorio) => {
        this.relatorio = relatorio;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.carregando = false;
      },
    });
  }

  get assinatura(): string {
    return this.tipo.assinatura ? 'Farmacêutico responsável - nome, CRF e assinatura' : '';
  }

  paginado(): boolean {
    return (this.relatorio?.page?.totalPages ?? 0) > 1;
  }

  // O navegador oferece "Salvar como PDF" na própria janela de impressão.
  // Com mais de uma página na tela, busca antes o relatório inteiro
  imprimir(): void {
    if (!this.paginado()) {
      window.print();
      return;
    }
    this.toast.limpar();
    this.completo = null;
    this.preparando = true;
    this.consulta = this.relatorioService.gerar(this.filtroGerado!).subscribe({
      next: (completo) => {
        this.completo = completo;
        this.preparando = false;
        afterNextRender(() => window.print(), { injector: this.injector });
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(this.textoErro(e));
        this.preparando = false;
      },
    });
  }

  baixarExcel(): void {
    const filtro = this.filtroGerado!;
    this.baixando = true;
    this.toast.limpar();
    this.relatorioService.excel(filtro).subscribe({
      next: (arquivo) => {
        baixarArquivo(arquivo, `${filtro.tipo.toLowerCase().replaceAll('_', '-')}-${filtro.fim}.xlsx`);
        this.baixando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(e.error?.detail ?? 'Não foi possível gerar o Excel. Gere o relatório de novo e tente outra vez.');
        this.baixando = false;
      },
    });
  }

  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
