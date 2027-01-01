import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { EscolhaMesComponent, nomeDoMes } from '../../../templates/escolha-mes/escolha-mes.component';
import { SEM_DADOS, graficoTotais, nomeMes } from '../../../templates/grafico/dados-grafico';
import { GraficoComponent } from '../../../templates/grafico/grafico.component';
import { textoErro } from '../../../util/erros';
import { hoje } from '../../../util/validacoes';
import { RISCOS } from '../../constantes/hospital';
import { Risco } from '../../model/atendimento';
import { NOMES_CID } from './constantes/nomes-cid';
import { Indicadores } from './model/indicadores';
import { textoMinutos } from '../../util/tempo';
import { IndicadoresService } from './indicadores.service';

const DESTINOS: Record<string, string> = {
  ALTA: 'Alta',
  INTERNACAO: 'Internação',
  TRANSFERENCIA: 'Transferência',
  DESISTENCIA: 'Foi embora antes',
  OBITO: 'Óbito',
  EVASAO: 'Saiu sem alta',
  NO_HOSPITAL: 'Ainda em atendimento',
};

const DIAS: Record<string, string> = {
  MONDAY: 'Seg',
  TUESDAY: 'Ter',
  WEDNESDAY: 'Qua',
  THURSDAY: 'Qui',
  FRIDAY: 'Sex',
  SATURDAY: 'Sáb',
  SUNDAY: 'Dom',
};

// Números do mês para a direção; nada aqui é digitado
@Component({
  selector: 'app-indicadores',
  imports: [DecimalPipe, EscolhaMesComponent, GraficoComponent, NgFor, NgIf],
  templateUrl: './indicadores.component.html',
})
export class IndicadoresComponent implements OnInit, OnDestroy {
  private indicadoresService = inject(IndicadoresService);

  mesAtual = hoje().substring(0, 7);
  mes = this.mesAtual;
  dados: Indicadores | null = null;
  erro = '';

  destinos = SEM_DADOS;
  porDia = SEM_DADOS;
  diagnosticos = SEM_DADOS;
  medicamentos = SEM_DADOS;
  internacoes = SEM_DADOS;

  nomeDoMes = nomeDoMes;
  textoMinutos = textoMinutos;

  private busca?: Subscription;

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    this.busca?.unsubscribe();
  }

  mudarMes(mes: string): void {
    this.mes = mes;
    this.dados = null;
    this.carregar();
  }

  risco(valor: Risco) {
    return RISCOS.find((r) => r.valor === valor)!;
  }

  imprimir(): void {
    window.print();
  }

  private carregar(): void {
    this.busca?.unsubscribe();
    this.erro = '';
    this.busca = this.indicadoresService.doMes(this.mes).subscribe({
      next: (d) => {
        this.dados = d;
        this.montarGraficos(d);
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  private montarGraficos(d: Indicadores): void {
    this.destinos = graficoTotais(d.destinos.map((x) => ({ nome: DESTINOS[x.destino] ?? x.destino, quantidade: x.quantidade })), 'Pacientes');
    this.porDia = graficoTotais(d.chegadasPorDia.map((x) => ({ nome: DIAS[x.dia], quantidade: x.media })), 'Média por dia');
    this.diagnosticos = graficoTotais(d.diagnosticos.map((x) => ({ ...x, nome: nomeCid(x.nome) })), 'Atendimentos');
    this.medicamentos = graficoTotais(d.medicamentos, 'Aplicações');
    this.internacoes = {
      rotulos: d.internacoesPorMes.map((m) => nomeMes(m.mes)),
      series: [
        { nome: 'Internações', valores: d.internacoesPorMes.map((m) => m.internacoes) },
        { nome: 'Saídas', valores: d.internacoesPorMes.map((m) => m.saidas) },
      ],
    };
  }
}

function nomeCid(categoria: string): string {
  if (categoria === 'OUTROS') {
    return 'Outros';
  }
  const nome = NOMES_CID[categoria];
  return nome ? `${categoria} ${nome}` : categoria;
}
