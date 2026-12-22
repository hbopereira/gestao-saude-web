import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';

import { ADMIN, FARMACIA, TRANSPORTE } from '../../constantes/perfis';
import { TIPOS_SAIDA } from '../../constantes/tipos-saida';
import { PainelFarmacia, PainelTransporte } from '../../model/painel';
import { AuthService } from '../../seguranca/auth.service';
import { GraficoComponent, SerieGrafico } from '../../templates/grafico/grafico.component';
import { InicioService } from './inicio.service';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface DadosGrafico {
  rotulos: string[];
  series: SerieGrafico[];
}

// Tela inicial: cada perfil vê os indicadores dos módulos a que tem acesso; o admin vê todos
@Component({
  selector: 'app-inicio',
  imports: [DatePipe, DecimalPipe, GraficoComponent, NgFor, NgIf, RouterLink],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.css',
})
export class InicioComponent implements OnInit {
  private inicioService = inject(InicioService);
  auth = inject(AuthService);

  hoje = new Date();
  farmacia: PainelFarmacia | null = null;
  carregando = false;
  erro = '';

  movimentacao: DadosGrafico = { rotulos: [], series: [] };
  saidasPorTipo: DadosGrafico = { rotulos: [], series: [] };
  estoquePorUnidade: DadosGrafico = { rotulos: [], series: [] };
  maisDispensados: DadosGrafico = { rotulos: [], series: [] };

  transporte: PainelTransporte | null = null;
  erroTransporte = '';
  viagensPorMes: DadosGrafico = { rotulos: [], series: [] };
  viagensPorVeiculo: DadosGrafico = { rotulos: [], series: [] };

  get veFarmacia(): boolean {
    return this.auth.temPerfil([ADMIN, FARMACIA]);
  }

  get veTransporte(): boolean {
    return this.auth.temPerfil([ADMIN, TRANSPORTE]);
  }

  // Hospital ainda não tem perfil próprio: só o admin vê
  get veOutrosModulos(): boolean {
    return this.auth.ehAdmin;
  }

  ngOnInit(): void {
    if (this.veFarmacia) {
      this.carregarFarmacia();
    }
    if (this.veTransporte) {
      this.carregarTransporte();
    }
  }

  carregarFarmacia(): void {
    this.carregando = true;
    this.erro = '';
    this.inicioService.farmacia().subscribe({
      next: (painel) => {
        this.farmacia = painel;
        this.montarGraficos(painel);
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.erro = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
        this.carregando = false;
      },
    });
  }

  carregarTransporte(): void {
    this.erroTransporte = '';
    this.inicioService.transporte().subscribe({
      next: (painel) => {
        this.transporte = painel;
        this.viagensPorMes = this.totais(painel.viagensPorMes.map((t) => ({ ...t, nome: this.nomeMes(t.nome) })), 'Viagens');
        this.viagensPorVeiculo = this.totais(painel.viagensPorVeiculo, 'Viagens');
      },
      error: (e: HttpErrorResponse) => {
        this.erroTransporte = e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
      },
    });
  }

  // Rola até a lista sem trocar a rota
  rolarPara(evento: Event, id: string): void {
    evento.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  // "2026-07" -> "jul/26"
  nomeMes(mes: string): string {
    const [ano, numero] = mes.split('-');
    return `${MESES[Number(numero) - 1]}/${ano.slice(2)}`;
  }

  vencido(validade: string): boolean {
    return validade < new Date().toLocaleDateString('sv-SE');
  }

  private montarGraficos(p: PainelFarmacia): void {
    this.movimentacao = {
      rotulos: p.movimentacaoMensal.map((m) => this.nomeMes(m.mes)),
      series: [
        { nome: 'Entradas', valores: p.movimentacaoMensal.map((m) => m.entradas) },
        { nome: 'Saídas', valores: p.movimentacaoMensal.map((m) => m.saidas) },
      ],
    };
    this.saidasPorTipo = {
      rotulos: p.saidasPorTipo.map((t) => TIPOS_SAIDA.find((d) => d.valor === t.nome)?.descricao ?? t.nome),
      series: [{ nome: 'Quantidade', valores: p.saidasPorTipo.map((t) => t.quantidade) }],
    };
    this.estoquePorUnidade = this.totais(p.estoquePorUnidade);
    this.maisDispensados = this.totais(p.maisDispensados);
  }

  private totais(lista: { nome: string; quantidade: number }[], serie = 'Quantidade'): DadosGrafico {
    return {
      rotulos: lista.map((t) => t.nome),
      series: [{ nome: serie, valores: lista.map((t) => t.quantidade) }],
    };
  }
}
