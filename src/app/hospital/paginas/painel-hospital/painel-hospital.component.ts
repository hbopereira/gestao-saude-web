import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { ADMIN, DO_HOSPITAL, ENFERMAGEM, FATURAMENTO, MEDICO } from '../../../constantes/perfis';
import { AuthService } from '../../../seguranca/auth.service';
import { textoErro } from '../../../util/erros';
import { ResumoAtendimentos } from '../../model/atendimento';
import { AtendimentoService } from '../pronto-atendimento/atendimento.service';
import { GraficosHospitalComponent } from './components/graficos-hospital/graficos-hospital.component';

// Parte do hospital na tela inicial
@Component({
  selector: 'app-painel-hospital',
  imports: [GraficosHospitalComponent, NgIf, RouterLink],
  templateUrl: './painel-hospital.component.html',
  styleUrl: '../../../templates/painel/painel.css',
})
export class PainelHospitalComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);

  private auth = inject(AuthService);

  // O faturamento não acompanha a fila; a recepção só vê os números do momento
  veNumeros = this.auth.temPerfil(DO_HOSPITAL);
  veGraficos = this.auth.temPerfil([ADMIN, ENFERMAGEM, MEDICO, FATURAMENTO]);

  // Cada perfil abre a tela em que trabalha
  telaClassificacao = this.auth.temPerfil([ADMIN, ENFERMAGEM, MEDICO]) ? '/hospital/classificacao' : '/hospital/recepcao';
  telaMedico = this.auth.temPerfil([ADMIN, MEDICO]) ? '/hospital/consulta' : this.telaClassificacao;

  telaPapel = this.auth.temPerfil([ADMIN, ENFERMAGEM]) ? '/hospital/fichas' : this.telaClassificacao;

  resumo: ResumoAtendimentos | null = null;
  erro = '';

  ngOnInit(): void {
    if (this.veNumeros) {
      this.carregar();
    }
  }

  carregar(): void {
    this.erro = '';
    this.atendimentoService.resumo().subscribe({
      next: (resumo) => (this.resumo = resumo),
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }
}
