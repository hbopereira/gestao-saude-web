import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { textoErro } from '../../../util/erros';
import { ResumoAtendimentos } from '../../model/atendimento';
import { AtendimentoService } from '../pronto-atendimento/atendimento.service';

// Parte do hospital na tela inicial
@Component({
  selector: 'app-painel-hospital',
  imports: [NgIf, RouterLink],
  templateUrl: './painel-hospital.component.html',
  styleUrl: '../../../templates/painel/painel.css',
})
export class PainelHospitalComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);

  resumo: ResumoAtendimentos | null = null;
  erro = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = '';
    this.atendimentoService.resumo().subscribe({
      next: (resumo) => (this.resumo = resumo),
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }
}
