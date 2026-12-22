import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { SEM_DADOS, graficoTotais, nomeMes } from '../../../templates/grafico/dados-grafico';
import { GraficoComponent } from '../../../templates/grafico/grafico.component';
import { PainelTransporte } from '../../model/painel-transporte';
import { PainelTransporteService } from './painel-transporte.service';

// Indicadores do transporte na tela inicial
@Component({
  selector: 'app-painel-transporte',
  imports: [DatePipe, DecimalPipe, GraficoComponent, NgFor, NgIf, RouterLink],
  templateUrl: './painel-transporte.component.html',
  styleUrl: '../../../templates/painel/painel.css',
})
export class PainelTransporteComponent implements OnInit {
  private painelService = inject(PainelTransporteService);

  painel: PainelTransporte | null = null;
  carregando = false;
  erro = '';

  viagensPorMes = SEM_DADOS;
  viagensPorVeiculo = SEM_DADOS;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = '';
    this.painelService.buscar().subscribe({
      next: (painel) => {
        this.painel = painel;
        this.montarGraficos(painel);
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.carregando = false;
      },
    });
  }

  private montarGraficos(p: PainelTransporte): void {
    this.viagensPorMes = graficoTotais(p.viagensPorMes.map((t) => ({ ...t, nome: nomeMes(t.nome) })), 'Viagens');
    this.viagensPorVeiculo = graficoTotais(p.viagensPorVeiculo, 'Viagens');
  }
}
