import { Component, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { RELATORIOS, TipoRelatorio } from '../../constantes/relatorios';
import { Produto } from '../../model/produto';
import { FiltroRelatorio, Relatorio } from '../../model/relatorio';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { FolhaRelatorioComponent } from '../../templates/folha-relatorio/folha-relatorio.component';
import { baixarArquivo } from '../../util/arquivos';
import { hoje } from '../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { RelatorioService } from './relatorio.service';

@Component({
  selector: 'app-relatorio',
  imports: [BuscaSelectComponent, FolhaRelatorioComponent, FormsModule, NgFor, NgIf],
  templateUrl: './relatorio.component.html',
})
export class RelatorioComponent {
  private relatorioService = inject(RelatorioService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);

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

  relatorio: Relatorio | null = null;
  // O Excel sai com os filtros do relatório que está na tela
  private filtroGerado: FiltroRelatorio | null = null;
  private consulta?: Subscription;

  carregando = false;
  baixando = false;
  erro = '';

  // O que está na tela deixa de valer quando um filtro muda
  mudarFiltro(): void {
    this.consulta?.unsubscribe();
    this.carregando = false;
    this.relatorio = null;
    this.erro = '';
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
    this.carregando = true;
    const filtro: FiltroRelatorio = {
      tipo: this.tipo.valor,
      inicio: this.tipo.data === 'PERIODO' ? this.inicio : null,
      fim: this.fim,
      unidadeSaudeId: this.unidadeSaudeId,
      produtoId: this.produtoId,
    };
    this.consulta = this.relatorioService.gerar(filtro).subscribe({
      next: (relatorio) => {
        this.relatorio = relatorio;
        this.filtroGerado = filtro;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.carregando = false;
      },
    });
  }

  // O navegador oferece "Salvar como PDF" na própria janela de impressão
  imprimir(): void {
    window.print();
  }

  baixarExcel(): void {
    const filtro = this.filtroGerado!;
    this.baixando = true;
    this.erro = '';
    this.relatorioService.excel(filtro).subscribe({
      next: (arquivo) => {
        baixarArquivo(arquivo, `${filtro.tipo.toLowerCase().replaceAll('_', '-')}-${filtro.fim}.xlsx`);
        this.baixando = false;
      },
      error: () => {
        this.erro = 'Não foi possível gerar o Excel. Gere o relatório de novo e tente outra vez.';
        this.baixando = false;
      },
    });
  }
}
