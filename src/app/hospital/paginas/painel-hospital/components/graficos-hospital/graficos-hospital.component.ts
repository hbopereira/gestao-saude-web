import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { DadosGrafico, SEM_DADOS, graficoTotais, nomeMes } from '../../../../../templates/grafico/dados-grafico';
import { GraficoComponent } from '../../../../../templates/grafico/grafico.component';
import { textoErro } from '../../../../../util/erros';
import { RISCOS } from '../../../../constantes/hospital';
import { PainelHospital } from '../../model/painel-hospital';
import { PainelHospitalService } from '../../painel-hospital.service';

const SEM_CLASSIFICACAO = { descricao: 'Sem classificação', cor: '#878787' };

const EXAMES: Record<string, string> = {
  NO_HOSPITAL: 'A fazer no hospital',
  DEPOIS_DA_ALTA: 'Depois da alta, no prazo',
  ATRASADO: 'Depois da alta, atrasado',
  ESPERANDO_RESULTADO: 'Esperando resultado',
};

// Carrega uma vez, ao abrir a tela: são totais, e não precisam acompanhar a fila
@Component({
  selector: 'app-graficos-hospital',
  imports: [GraficoComponent, NgIf],
  templateUrl: './graficos-hospital.component.html',
})
export class GraficosHospitalComponent implements OnInit {
  private painelService = inject(PainelHospitalService);

  carregado = false;
  erro = '';

  porMes = SEM_DADOS;
  porHora = SEM_DADOS;
  porCor = SEM_DADOS;
  exames = SEM_DADOS;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.erro = '';
    this.painelService.buscar().subscribe({
      next: (painel) => {
        this.montarGraficos(painel);
        this.carregado = true;
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  private montarGraficos(p: PainelHospital): void {
    this.porMes = graficoTotais(p.atendimentosPorMes.map((t) => ({ ...t, nome: nomeMes(t.nome) })), 'Atendimentos');
    this.porHora = graficoTotais(p.chegadasPorHora.map((t) => ({ ...t, nome: `${t.nome}h` })), 'Chegadas');
    this.porCor = this.graficoCores(p);
    this.exames = graficoTotais(p.examesPendentes.map((t) => ({ ...t, nome: EXAMES[t.nome] ?? t.nome })), 'Exames');
  }

  // As barras usam as mesmas cores da classificação
  private graficoCores(p: PainelHospital): DadosGrafico {
    const riscos = p.atendimentosPorCor.map((t) => RISCOS.find((r) => r.valor === t.nome) ?? SEM_CLASSIFICACAO);
    return {
      rotulos: riscos.map((r) => r.descricao),
      series: [{ nome: 'Atendimentos', valores: p.atendimentosPorCor.map((t) => t.quantidade), cores: riscos.map((r) => r.cor) }],
    };
  }
}
