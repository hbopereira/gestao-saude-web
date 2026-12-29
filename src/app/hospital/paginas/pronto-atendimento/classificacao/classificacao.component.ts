import { Component, inject, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { avisarAoSair } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../util/erros';
import { Classificacao, FichaAtendimento, ItemFila, StatusAtendimento } from '../../../model/atendimento';
import { idade } from '../../../util/tempo';
import { AtendimentoService } from '../atendimento.service';
import { CamposClassificacaoComponent } from '../components/campos-classificacao/campos-classificacao.component';
import { DigitarFichaComponent } from '../components/digitar-ficha/digitar-ficha.component';
import { FichaImpressaComponent } from '../components/ficha-impressa/ficha-impressa.component';
import { FilaComponent } from '../components/fila/fila.component';
import { classificacaoDaFicha, classificacaoValida } from '../util/classificacao';

@Component({
  selector: 'app-classificacao',
  imports: [CamposClassificacaoComponent, DigitarFichaComponent, FichaImpressaComponent, FilaComponent, FormsModule, NgIf],
  templateUrl: './classificacao.component.html',
})
export class ClassificacaoComponent {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  private fila = viewChild(FilaComponent);

  // Quem já tem cor também aparece, para reclassificar se piorar
  naEspera: StatusAtendimento[] = ['AGUARDANDO_CLASSIFICACAO', 'AGUARDANDO_MEDICO'];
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
        this.dados = { ...classificacaoDaFicha(f), noPapel: false };
        this.original = JSON.stringify(this.dados);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  valido(): boolean {
    return classificacaoValida(this.dados);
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
        this.toast.sucesso(this.dados!.noPapel ? `Sinais da senha ${this.ficha!.senha} salvos. A ficha está em Fichas para digitar.`
          : `Senha ${this.ficha!.senha} na fila do médico.`);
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
