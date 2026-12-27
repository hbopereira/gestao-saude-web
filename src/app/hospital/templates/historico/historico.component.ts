import { Component, OnChanges, inject, input } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { textoErro } from '../../../util/erros';
import { EventoHistorico } from '../../model/atendimento';
import { AtendimentoService } from '../../paginas/pronto-atendimento/atendimento.service';

const TAMANHO = 5;

const TIPOS: Record<EventoHistorico['tipo'], { texto: string; icone: string }> = {
  ATENDIMENTO: { texto: 'Pronto-atendimento', icone: 'bi-clipboard2-pulse' },
  MEDICACAO: { texto: 'Aplicado no hospital', icone: 'bi-bandaid' },
  EXAME: { texto: 'Exame no hospital', icone: 'bi-droplet' },
  DISPENSACAO: { texto: 'Retirou na farmácia', icone: 'bi-capsule' },
  VIAGEM: { texto: 'Viagem pelo transporte', icone: 'bi-truck-front' },
};

// O que o paciente já fez no município: atendimentos, remédios e viagens
@Component({
  selector: 'app-historico',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './historico.component.html',
})
export class HistoricoComponent implements OnChanges {
  private atendimentoService = inject(AtendimentoService);

  atendimentoId = input.required<number>();

  eventos: EventoHistorico[] = [];
  tipos = TIPOS;
  temMais = false;
  carregando = false;
  erro = '';
  private pagina = 0;

  ngOnChanges(): void {
    this.eventos = [];
    this.carregar(0);
  }

  carregarMais(): void {
    this.carregar(this.pagina + 1);
  }

  private carregar(pagina: number): void {
    this.carregando = true;
    this.erro = '';
    this.atendimentoService.historico(this.atendimentoId(), pagina, TAMANHO).subscribe({
      next: (resposta) => {
        this.eventos = [...this.eventos, ...resposta.content];
        this.pagina = pagina;
        this.temMais = pagina + 1 < resposta.page.totalPages;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }
}
