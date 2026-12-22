import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { ConferenciaBnafar, DadosLote, PendenciaBnafar } from '../../model/bnafar';
import { AuthService } from '../../seguranca/auth.service';
import { baixarArquivo } from '../../util/arquivos';
import { cnpjValido, hoje, limparCnpj, ontem, preenchido } from '../../util/validacoes';
import { BnafarService } from './bnafar.service';

@Component({
  selector: 'app-bnafar',
  imports: [FormsModule, NgFor, NgIf, RouterLink],
  templateUrl: './bnafar.component.html',
})
export class BnafarComponent implements OnInit {
  auth = inject(AuthService);
  private bnafarService = inject(BnafarService);

  hoje = hoje();
  // O Ministério recebe todo dia a posição do dia anterior
  data = ontem();
  conferencia: ConferenciaBnafar | null = null;
  private consulta?: Subscription;

  // Lote aberto para completar
  lote: PendenciaBnafar | null = null;
  dados: DadosLote = { valorUnitario: null, cnpjFabricante: '' };

  carregando = false;
  salvando = false;
  mensagem = '';
  erro = '';

  ngOnInit(): void {
    this.conferir();
  }

  conferir(): void {
    this.consulta?.unsubscribe();
    this.conferencia = null;
    this.lote = null;
    if (!this.data || this.data > this.hoje) {
      return;
    }
    this.erro = '';
    this.carregando = true;
    this.consulta = this.bnafarService.conferir(this.data).subscribe({
      next: (conferencia) => {
        this.conferencia = conferencia;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregando = false;
      },
    });
  }

  completar(pendencia: PendenciaBnafar): void {
    this.mensagem = '';
    this.erro = '';
    this.lote = pendencia;
    this.dados = { valorUnitario: null, cnpjFabricante: '' };
  }

  falta(item: string): boolean {
    return !!this.lote?.faltando.includes(item);
  }

  cnpjComErro(): boolean {
    return preenchido(this.dados.cnpjFabricante) && !cnpjValido(this.dados.cnpjFabricante);
  }

  // Pode salvar só um dos dois, se o outro ainda não estiver à mão
  dadosValidos(): boolean {
    const { valorUnitario, cnpjFabricante } = this.dados;
    return (valorUnitario !== null || preenchido(cnpjFabricante)) && (valorUnitario === null || valorUnitario > 0)
      && !this.cnpjComErro();
  }

  salvarLote(): void {
    if (!this.dadosValidos() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.bnafarService.completarLote(this.lote!.id, {
      valorUnitario: this.dados.valorUnitario,
      cnpjFabricante: limparCnpj(this.dados.cnpjFabricante) || null,
    }).subscribe({
      next: () => {
        this.mensagem = 'Lote atualizado.';
        this.salvando = false;
        this.conferir();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.salvando = false;
      },
    });
  }

  baixar(): void {
    const data = this.data;
    this.erro = '';
    this.bnafarService.gerar(data).subscribe({
      next: (registros) => baixarArquivo(
        new Blob([JSON.stringify(registros, null, 2)], { type: 'application/json' }),
        `bnafar-posicao-estoque-${data}.json`),
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private mostrarErro(e: HttpErrorResponse): void {
    this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
