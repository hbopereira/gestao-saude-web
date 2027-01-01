import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';

import { COR_GRADE, COR_TEXTO_EIXO, CORES_SERIES } from './cores-graficos';
import { quebrarRotulo } from './dados-grafico';

// Registra só o que é usado, para o pacote ficar menor
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export interface SerieGrafico {
  nome: string;
  valores: number[];
  // Uma cor por barra, quando a cor já tem significado, como na classificação de risco
  cores?: string[];
}

// Gráfico de barras com opção de ver os mesmos dados em tabela
@Component({
  selector: 'app-grafico',
  imports: [NgFor, NgIf],
  templateUrl: './grafico.component.html',
  styleUrl: './grafico.component.css',
})
export class GraficoComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) titulo = '';
  @Input() rotulos: string[] = [];
  @Input() series: SerieGrafico[] = [];
  @Input() horizontal = false;
  @Input() unidade = '';
  @Input() textoSemDados = 'Sem dados no período';

  @ViewChild('tela') tela?: ElementRef<HTMLCanvasElement>;

  mostrarTabela = false;
  private grafico?: Chart;

  get semDados(): boolean {
    return this.rotulos.length === 0 || this.series.every((s) => s.valores.every((v) => !v));
  }

  get cores(): string[] {
    return this.series.map((_, i) => CORES_SERIES[i]);
  }

  // Altura cresce com o número de barras no gráfico horizontal
  get altura(): number {
    return this.horizontal ? Math.max(160, this.rotulos.length * 44 + 40) : 260;
  }

  ngAfterViewInit(): void {
    this.desenhar();
  }

  ngOnChanges(): void {
    this.desenhar();
  }

  ngOnDestroy(): void {
    this.grafico?.destroy();
  }

  alternarTabela(): void {
    this.mostrarTabela = !this.mostrarTabela;
    // O canvas volta ao DOM ao fechar a tabela
    setTimeout(() => this.desenhar());
  }

  formatar(valor: number): string {
    return valor.toLocaleString('pt-BR');
  }

  private desenhar(): void {
    this.grafico?.destroy();
    this.grafico = undefined;
    const canvas = this.tela?.nativeElement;
    if (!canvas || this.semDados || this.mostrarTabela) {
      return;
    }
    const eixoValor = {
      beginAtZero: true,
      grid: { color: COR_GRADE },
      border: { display: false },
      ticks: { color: COR_TEXTO_EIXO, precision: 0, callback: (v: string | number) => Number(v).toLocaleString('pt-BR') },
    };
    const eixoCategoria = { grid: { display: false }, ticks: { color: COR_TEXTO_EIXO } };
    const eixoNomes = {
      ...eixoCategoria,
      ticks: { color: COR_TEXTO_EIXO, callback: (i: string | number) => quebrarRotulo(this.rotulos[Number(i)]) },
    };

    this.grafico = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: this.rotulos,
        datasets: this.series.map((serie, i) => ({
          label: serie.nome,
          data: serie.valores,
          backgroundColor: serie.cores ?? CORES_SERIES[i],
          hoverBackgroundColor: serie.cores ?? CORES_SERIES[i],
          // Ponta arredondada só no fim da barra; base reta no eixo
          borderRadius: 4,
          borderSkipped: 'start',
          maxBarThickness: 28,
          categoryPercentage: 0.7,
          barPercentage: 0.9,
        })),
      },
      options: {
        indexAxis: this.horizontal ? 'y' : 'x',
        maintainAspectRatio: false,
        animation: { duration: 300 },
        interaction: { mode: 'index', intersect: false },
        scales: this.horizontal ? { x: eixoValor, y: eixoNomes } : { x: eixoCategoria, y: eixoValor },
        plugins: {
          // Legenda só com duas séries ou mais
          legend: {
            display: this.series.length > 1,
            position: 'top',
            align: 'end',
            labels: { boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 2, color: COR_TEXTO_EIXO },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('pt-BR')}${this.unidade ? ' ' + this.unidade : ''}`,
            },
          },
        },
      },
    });
  }
}
