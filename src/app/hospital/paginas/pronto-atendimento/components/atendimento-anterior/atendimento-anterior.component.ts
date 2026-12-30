import { Component, OnInit, inject, input, output } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { ADMIN, MEDICO } from '../../../../../constantes/perfis';
import { AuthService } from '../../../../../seguranca/auth.service';
import { textoErro } from '../../../../../util/erros';
import { RISCOS } from '../../../../constantes/hospital';
import { AtendimentoPassado, FichaAtendimento, Risco } from '../../../../model/atendimento';
import { ImpressosAltaComponent } from '../../../../templates/impressos-alta/impressos-alta.component';
import { idade } from '../../../../util/tempo';
import { DocumentoImpressoComponent } from '../../../documento/components/documento-impresso/documento-impresso.component';
import { DocumentosAtendimentoComponent } from '../../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { ListaExamesComponent } from '../../../exame/components/lista-exames/lista-exames.component';
import { FolhaInternacaoComponent } from '../../../internacao/components/folha-internacao/folha-internacao.component';
import { ListaMedicacaoComponent } from '../../../medicacao/components/lista-medicacao/lista-medicacao.component';
import { AtendimentoService } from '../../atendimento.service';
import { situacaoAnterior } from '../../util/situacao-anterior';
import { SinaisFichaComponent } from '../sinais-ficha/sinais-ficha.component';

// Um atendimento que já passou, só para ver e imprimir de novo. Receita e documentos são só do médico
@Component({
  selector: 'app-atendimento-anterior',
  imports: [DatePipe, DocumentoImpressoComponent, DocumentosAtendimentoComponent, FolhaInternacaoComponent, ImpressosAltaComponent, ListaExamesComponent,
    ListaMedicacaoComponent, NgIf, RouterLink, SinaisFichaComponent],
  templateUrl: './atendimento-anterior.component.html',
  styleUrl: './atendimento-anterior.component.css',
})
export class AtendimentoAnteriorComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);

  item = input.required<AtendimentoPassado>();
  // Nome da lista para onde volta
  origem = input('Atendimentos anteriores');
  fechado = output<void>();

  ehMedico = inject(AuthService).temPerfil([ADMIN, MEDICO]);
  ficha: FichaAtendimento | null = null;
  erro = '';
  // Exames e medicação deste atendimento
  filtro: { atendimentoId?: number } = {};

  // O que está na tela para imprimir
  receita = false;
  resumo = false;
  documento: number | null = null;

  idade = idade;
  situacao = situacaoAnterior;
  risco = (valor: Risco | null) => RISCOS.find((r) => r.valor === valor);

  ngOnInit(): void {
    window.scrollTo({ top: 0 });
    this.filtro = { atendimentoId: this.item().id };
    this.atendimentoService.ficha(this.item().id).subscribe({
      next: (ficha) => (this.ficha = ficha),
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  chegada(): Date {
    return new Date(this.item().chegadaEm);
  }
}
