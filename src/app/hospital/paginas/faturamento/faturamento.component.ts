import { Component, OnDestroy, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EscolhaMesComponent, nomeDoMes } from '../../../templates/escolha-mes/escolha-mes.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { hoje } from '../../../util/validacoes';
import { situacoesAih } from '../../constantes/faturamento';
import { ItemAih, ProcedimentoResumo, ResumoMes } from '../../model/faturamento';
import { enviarAte, formatarProcedimento, prazoAcabando } from '../../util/faturamento';
import { ListaPaginada } from '../../util/lista-paginada';
import { PendenciasComponent } from './components/pendencias/pendencias.component';
import { FaturamentoService } from './faturamento.service';

const CHAVE_MES = 'gestao-saude.mes-faturamento';

// O que vai para o SUS no mês e o que ainda falta completar
@Component({
  selector: 'app-faturamento',
  imports: [BuscaSelectComponent, DatePipe, EscolhaMesComponent, FormsModule, NgFor, NgIf, PaginacaoComponent, PendenciasComponent, RouterLink,
    TabelaCartoesDirective],
  templateUrl: './faturamento.component.html',
})
export class FaturamentoComponent implements OnInit, OnDestroy {
  private faturamentoService = inject(FaturamentoService);
  private toast = inject(ToastService);

  // Ao voltar de uma internação, continua no mesmo mês
  mes = sessionStorage.getItem(CHAVE_MES) ?? hoje().substring(0, 7);
  resumo: ResumoMes | null = null;
  erro = '';
  aihs = new ListaPaginada<ItemAih>((pagina, tamanho) => this.faturamentoService.internacoes(this.mes, pagina, tamanho));

  trocandoProcedimento = false;
  procedimentoId: number | null = null;
  salvando = false;

  situacoes = situacoesAih();
  formatarProcedimento = formatarProcedimento;
  buscarProcedimentos = (texto: string, pagina: number) => this.faturamentoService.escolherProcedimento(false, texto, pagina);
  rotuloProcedimento = (p: ProcedimentoResumo) => `${formatarProcedimento(p.codigo)} ${p.nome}`;

  private pendencias = viewChild(PendenciasComponent);
  private busca?: Subscription;

  ngOnInit(): void {
    this.carregarResumo();
    this.aihs.carregar();
  }

  ngOnDestroy(): void {
    this.busca?.unsubscribe();
    this.aihs.parar();
  }

  mudarMes(mes: string): void {
    this.mes = mes;
    sessionStorage.setItem(CHAVE_MES, mes);
    this.resumo = null;
    this.carregarResumo();
    this.aihs.carregando = true;
    this.aihs.itens = [];
    this.aihs.ir(0);
  }

  // Corrigir um cadastro muda os números e também as internações dele
  corrigido(): void {
    this.carregarResumo();
    this.aihs.carregar();
  }

  prazo(item: ItemAih): string {
    return item.encerradaEm && item.situacao !== 'ENVIADA' ? nomeDoMes(enviarAte(item.encerradaEm)) : '';
  }

  acabando(item: ItemAih): boolean {
    return !!item.encerradaEm && !['ENVIADA', 'VENCIDA'].includes(item.situacao) && prazoAcabando(item.encerradaEm);
  }

  usarProcedimento(): void {
    if (!this.procedimentoId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.faturamentoService.usarProcedimento(this.procedimentoId).subscribe({
      next: () => {
        this.toast.sucesso('Procedimento do pronto-atendimento salvo.');
        this.salvando = false;
        this.trocandoProcedimento = false;
        this.procedimentoId = null;
        this.carregarResumo();
        // O que falta depende do tipo do procedimento
        this.pendencias()?.recarregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  private carregarResumo(): void {
    this.busca?.unsubscribe();
    this.busca = this.faturamentoService.resumo(this.mes).subscribe({
      next: (r) => {
        this.resumo = r;
        this.erro = '';
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }
}
