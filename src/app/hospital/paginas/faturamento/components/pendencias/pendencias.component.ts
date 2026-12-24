import { Component, OnChanges, OnDestroy, SimpleChanges, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { Pendencia, ResumoMes, TipoPendencia } from '../../../../model/faturamento';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { CorrigirDadosComponent } from '../corrigir-dados/corrigir-dados.component';
import { FaturamentoService } from '../../faturamento.service';

// Cada linha é um cadastro: corrigir uma vez resolve todos os atendimentos dele
@Component({
  selector: 'app-pendencias',
  imports: [CorrigirDadosComponent, DatePipe, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './pendencias.component.html',
})
export class PendenciasComponent implements OnChanges, OnDestroy {
  private faturamentoService = inject(FaturamentoService);

  mes = input.required<string>();
  resumo = input<ResumoMes | null>(null);
  corrigido = output<void>();

  tipo: TipoPendencia = 'PACIENTE';
  corrigindo: Pendencia | null = null;
  lista = new ListaPaginada<Pendencia>((pagina, tamanho) => this.faturamentoService.pendencias(this.tipo, this.mes(), pagina, tamanho));

  abas: { tipo: TipoPendencia; titulo: string; vazio: string }[] = [
    { tipo: 'PACIENTE', titulo: 'Pacientes', vazio: 'Nenhum paciente com dado faltando' },
    { tipo: 'PROFISSIONAL', titulo: 'Médicos', vazio: 'Nenhum médico sem Cartão SUS ou ocupação' },
    { tipo: 'CID', titulo: 'Sem CID', vazio: 'Nenhum atendimento sem CID' },
  ];

  ngOnChanges(mudancas: SimpleChanges): void {
    if (mudancas['mes']) {
      this.abrir(this.tipo);
    }
  }

  ngOnDestroy(): void {
    this.lista.parar();
  }

  quantidade(tipo: TipoPendencia): number {
    const r = this.resumo();
    return !r ? 0 : tipo === 'PACIENTE' ? r.pacientes : tipo === 'PROFISSIONAL' ? r.profissionais : r.atendimentosSemCid;
  }

  vazio(): string {
    return this.abas.find((a) => a.tipo === this.tipo)!.vazio;
  }

  abrir(tipo: TipoPendencia): void {
    this.tipo = tipo;
    this.lista.carregando = true;
    this.lista.itens = [];
    this.lista.ir(0);
  }

  recarregar(): void {
    this.abrir(this.tipo);
  }

  salvo(): void {
    this.corrigindo = null;
    this.lista.carregar();
    this.corrigido.emit();
  }
}
