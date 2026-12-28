import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { AuthService } from '../../../seguranca/auth.service';
import { ToastService } from '../../../templates/toast/toast.service';
import { baixarArquivo } from '../../../util/arquivos';
import { textoErro } from '../../../util/erros';
import { UnidadeSelectComponent } from '../../templates/unidade-select/unidade-select.component';
import { ImportacaoService } from './importacao.service';
import { ConferenciaImportacao, ResultadoImportacao } from './model/importacao';

// Primeiro confere, sem gravar; só a planilha sem erros pode ser importada
@Component({
  selector: 'app-importacao',
  imports: [NgFor, NgIf, RouterLink, TabelaCartoesDirective, UnidadeSelectComponent],
  templateUrl: './importacao.component.html',
})
export class ImportacaoComponent {
  private importacaoService = inject(ImportacaoService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private campoArquivo = viewChild.required<ElementRef<HTMLInputElement>>('campoArquivo');

  unidadeSaudeId = this.auth.unidadeSaudeId;
  arquivo: File | null = null;
  conferencia: ConferenciaImportacao | null = null;
  resultado: ResultadoImportacao | null = null;
  baixando = false;
  conferindo = false;
  importando = false;
  private consulta?: Subscription;

  baixarModelo(): void {
    this.baixando = true;
    this.toast.limpar();
    this.importacaoService.modelo().subscribe({
      next: (conteudo) => {
        this.baixando = false;
        baixarArquivo(conteudo, 'modelo-estoque.xlsx');
      },
      error: () => {
        this.baixando = false;
        this.toast.erro('Não foi possível baixar o modelo. Tente novamente.');
      },
    });
  }

  escolher(arquivos: FileList | null): void {
    this.arquivo = arquivos?.[0] ?? null;
    this.recomecar();
  }

  // A conferência vale só para este arquivo e esta unidade
  recomecar(): void {
    this.consulta?.unsubscribe();
    this.conferindo = false;
    this.conferencia = null;
    this.resultado = null;
    this.toast.limpar();
  }

  conferir(): void {
    if (!this.arquivo) {
      return;
    }
    this.recomecar();
    this.conferindo = true;
    this.consulta = this.importacaoService.conferir(this.arquivo, this.unidadeSaudeId).subscribe({
      next: (conferencia) => {
        this.conferencia = conferencia;
        this.conferindo = false;
      },
      error: (e: HttpErrorResponse) => {
        this.conferindo = false;
        this.avisarErro(e);
      },
    });
  }

  importar(): void {
    if (!this.arquivo || !this.conferencia || this.conferencia.totalErros > 0 || this.importando) {
      return;
    }
    this.importando = true;
    this.toast.limpar();
    this.importacaoService.importar(this.arquivo, this.unidadeSaudeId).subscribe({
      next: (resultado) => {
        this.importando = false;
        this.conferencia = null;
        this.resultado = resultado;
        this.limparArquivo();
        this.toast.sucesso('Planilha importada.');
      },
      error: (e: HttpErrorResponse) => {
        this.importando = false;
        // Algo mudou desde a conferência: precisa conferir de novo
        this.conferencia = null;
        this.avisarErro(e);
      },
    });
  }

  private limparArquivo(): void {
    this.arquivo = null;
    this.campoArquivo().nativeElement.value = '';
  }

  private avisarErro(e: HttpErrorResponse): void {
    // Sem resposta, com a API no ar: em geral o arquivo foi salvo depois de escolhido e o navegador não o lê mais
    this.toast.erro(textoErro(e) + (e.status === 0 ? ' Se você alterou a planilha, escolha o arquivo de novo.' : ''));
  }
}
