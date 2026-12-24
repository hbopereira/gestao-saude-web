import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { SEM_DADOS, graficoTotais, nomeMes } from '../../../templates/grafico/dados-grafico';
import { GraficoComponent } from '../../../templates/grafico/grafico.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { TIPOS_SAIDA } from '../../constantes/tipos-saida';
import { PainelFarmacia } from '../../model/painel-farmacia';
import { PainelFarmaciaService } from './painel-farmacia.service';

// Indicadores da farmácia na tela inicial
@Component({
  selector: 'app-painel-farmacia',
  imports: [DatePipe, GraficoComponent, NgFor, NgIf, RouterLink, TabelaCartoesDirective],
  templateUrl: './painel-farmacia.component.html',
  styleUrl: '../../../templates/painel/painel.css',
})
export class PainelFarmaciaComponent implements OnInit {
  private painelService = inject(PainelFarmaciaService);

  painel: PainelFarmacia | null = null;
  carregando = false;
  erro = '';

  movimentacao = SEM_DADOS;
  saidasPorTipo = SEM_DADOS;
  estoquePorUnidade = SEM_DADOS;
  maisDispensados = SEM_DADOS;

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

  // Rola até a lista sem trocar a rota
  rolarPara(evento: Event, id: string): void {
    evento.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  vencido(validade: string): boolean {
    return validade < new Date().toLocaleDateString('sv-SE');
  }

  private montarGraficos(p: PainelFarmacia): void {
    this.movimentacao = {
      rotulos: p.movimentacaoMensal.map((m) => nomeMes(m.mes)),
      series: [
        { nome: 'Entradas', valores: p.movimentacaoMensal.map((m) => m.entradas) },
        { nome: 'Saídas', valores: p.movimentacaoMensal.map((m) => m.saidas) },
      ],
    };
    this.saidasPorTipo = graficoTotais(
      p.saidasPorTipo.map((t) => ({ ...t, nome: TIPOS_SAIDA.find((d) => d.valor === t.nome)?.descricao ?? t.nome })));
    this.estoquePorUnidade = graficoTotais(p.estoquePorUnidade);
    this.maisDispensados = graficoTotais(p.maisDispensados);
  }
}
