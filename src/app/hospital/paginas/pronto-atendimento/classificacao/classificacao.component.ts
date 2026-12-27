import { Component, inject, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { avisarAoSair } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../util/erros';
import { preenchido } from '../../../../util/validacoes';
import { RISCOS } from '../../../constantes/hospital';
import { Classificacao, FichaAtendimento, ItemFila, Risco, StatusAtendimento } from '../../../model/atendimento';
import { idade } from '../../../util/tempo';
import { AtendimentoService } from '../atendimento.service';
import { AtendidoPapelComponent } from '../components/atendido-papel/atendido-papel.component';
import { FichaImpressaComponent } from '../components/ficha-impressa/ficha-impressa.component';
import { FilaComponent } from '../components/fila/fila.component';

@Component({
  selector: 'app-classificacao',
  imports: [AtendidoPapelComponent, ErroCampoDirective, FichaImpressaComponent, FilaComponent, FormsModule, NgFor, NgIf],
  templateUrl: './classificacao.component.html',
})
export class ClassificacaoComponent {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  private fila = viewChild(FilaComponent);

  // Quem já tem cor também aparece, para reclassificar se piorar
  naEspera: StatusAtendimento[] = ['AGUARDANDO_CLASSIFICACAO', 'AGUARDANDO_MEDICO'];
  riscos = RISCOS;
  idade = idade;

  ficha: FichaAtendimento | null = null;
  dados: Classificacao | null = null;
  campos: CamposComErro = {};
  salvando = false;
  // Atendimento com a ficha de papel aberta para imprimir
  imprimindo: number | null = null;
  // Paciente que o médico atendeu no papel
  noPapel: ItemFila | null = null;

  // Como os dados estavam ao abrir
  private original = '';

  constructor() {
    avisarAoSair(() => !!this.dados && JSON.stringify(this.dados) !== this.original);
  }

  chamar(item: ItemFila): void {
    this.toast.limpar();
    this.atendimentoService.chamar(item.id, 'Classificação de risco').subscribe({
      next: () => {
        this.toast.sucesso(`Senha ${item.senha} chamada na TV.`);
        this.fila()?.carregar();
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  abrir(item: ItemFila): void {
    this.toast.limpar();
    this.atendimentoService.ficha(item.id).subscribe({
      next: (f) => {
        this.ficha = f;
        this.campos = {};
        this.dados = {
          queixa: f.queixa, risco: f.risco, alergias: f.paciente.alergias, pressaoSistolica: f.pressaoSistolica,
          pressaoDiastolica: f.pressaoDiastolica, batimentos: f.batimentos, respiracao: f.respiracao,
          temperatura: f.temperatura, saturacao: f.saturacao, glicemia: f.glicemia,
          peso: f.peso, acidenteTrabalho: f.acidenteTrabalho,
        };
        this.original = JSON.stringify(this.dados);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  escolher(risco: Risco): void {
    this.dados!.risco = risco;
  }

  valido(): boolean {
    return !!this.dados?.risco && preenchido(this.dados.queixa);
  }

  salvar(imprimir = false): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.atendimentoService.classificar(this.ficha!.id, this.dados!).subscribe({
      next: () => {
        this.toast.sucesso(`Senha ${this.ficha!.senha} na fila do médico.`);
        this.salvando = false;
        this.imprimindo = imprimir ? this.ficha!.id : null;
        this.fechar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    this.ficha = null;
    this.dados = null;
  }
}
