import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { concatMap, from, toArray } from 'rxjs';

import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { inteiroPositivo } from '../../../util/validacoes';
import { RISCOS } from '../../constantes/hospital';
import { PrazoRisco } from '../../model/atendimento';
import { CadastroExamesComponent } from './components/cadastro-exames/cadastro-exames.component';
import { CadastroLeitosComponent } from './components/cadastro-leitos/cadastro-leitos.component';
import { HorariosPlantaoComponent } from './components/horarios-plantao/horarios-plantao.component';
import { LimitesSinaisComponent } from './components/limites-sinais/limites-sinais.component';
import { PrazoExameComponent } from './components/prazo-exame/prazo-exame.component';
import { RegrasVisitaComponent } from './components/regras-visita/regras-visita.component';
import { SatelitePadraoComponent } from './components/satelite-padrao/satelite-padrao.component';
import { ConfiguracaoHospitalService, UnidadeEstoque } from './configuracao-hospital.service';

type Aba = 'pronto' | 'estoque' | 'exames' | 'leitos' | 'plantao' | 'sinais';

@Component({
  selector: 'app-configuracao-hospital',
  imports: [BuscaSelectComponent, CadastroExamesComponent, CadastroLeitosComponent, FormsModule, HorariosPlantaoComponent, LimitesSinaisComponent, NgFor, NgIf,
    PrazoExameComponent, RegrasVisitaComponent, SatelitePadraoComponent],
  templateUrl: './configuracao-hospital.component.html',
})
export class ConfiguracaoHospitalComponent implements OnInit {
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private toast = inject(ToastService);

  abas: { valor: Aba; descricao: string }[] = [
    { valor: 'pronto', descricao: 'Pronto atendimento' },
    { valor: 'estoque', descricao: 'Estoque e receita' },
    { valor: 'exames', descricao: 'Exames' },
    { valor: 'leitos', descricao: 'Leitos' },
    { valor: 'plantao', descricao: 'Plantão e visitas' },
    { valor: 'sinais', descricao: 'Limites dos sinais' },
  ];
  aba: Aba = 'pronto';
  // Cada aba só carrega ao ser aberta, e continua montada depois: o que foi digitado não se perde ao trocar
  abertas = new Set<Aba>([this.aba]);

  prazos: PrazoRisco[] = [];
  salvando = false;
  enderecoTv = '';

  diasReceita: number | null = null;

  unidadeId: number | null = null;
  unidadeConhecida: UnidadeEstoque | null = null;
  unidadeCarregada = false;
  unidadeSalva: number | null = null;
  buscarUnidades = (texto: string, pagina: number) => this.configuracaoService.buscarUnidades(texto, pagina);
  rotuloUnidade = (u: UnidadeEstoque) => u.nome;

  risco = (valor: string) => RISCOS.find((r) => r.valor === valor)!;

  ngOnInit(): void {
    this.configuracaoService.unidade().subscribe({
      next: (unidade) => {
        this.unidadeConhecida = unidade;
        this.unidadeId = unidade?.id ?? null;
        this.unidadeSalva = this.unidadeId;
        this.unidadeCarregada = true;
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
    this.configuracaoService.validadeReceita().subscribe({
      next: (dias) => (this.diasReceita = dias),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
    this.configuracaoService.prazos().subscribe({
      next: (prazos) => (this.prazos = prazos),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
    this.configuracaoService.enderecoTv().subscribe({
      next: (endereco) => this.mostrarEndereco(endereco),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  abrir(aba: Aba): void {
    this.aba = aba;
    this.abertas.add(aba);
  }

  salvarUnidade(): void {
    if (!this.unidadeId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    const unidadeId = this.unidadeId;
    this.configuracaoService.escolherUnidade(unidadeId).subscribe({
      next: () => {
        this.unidadeSalva = unidadeId;
        this.toast.sucesso('Estoque do hospital atualizado.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  diasValidos(): boolean {
    return inteiroPositivo(this.diasReceita) && this.diasReceita! <= 180;
  }

  salvarDias(): void {
    if (!this.diasValidos() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.configuracaoService.alterarValidadeReceita(this.diasReceita!).subscribe({
      next: () => {
        this.toast.sucesso('Validade atualizada. Vale para as próximas altas.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  prazosValidos(): boolean {
    return this.prazos.length > 0 && this.prazos.every((p) => inteiroPositivo(p.minutos, true) && p.minutos <= 1440);
  }

  salvarPrazos(): void {
    if (!this.prazosValidos() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    from(this.prazos).pipe(concatMap((p) => this.configuracaoService.alterarPrazo(p.risco, p.minutos)), toArray()).subscribe({
      next: () => {
        this.toast.sucesso('Prazos atualizados.');
        this.salvando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  trocarEndereco(): void {
    this.toast.limpar();
    this.configuracaoService.trocarEnderecoTv().subscribe({
      next: (endereco) => {
        this.mostrarEndereco(endereco);
        this.toast.sucesso('Endereço trocado. Abra o novo na TV.');
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  private mostrarEndereco(endereco: string): void {
    this.enderecoTv = window.location.origin + endereco;
  }
}
