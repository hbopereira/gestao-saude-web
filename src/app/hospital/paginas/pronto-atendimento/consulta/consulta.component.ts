import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../util/erros';
import { preenchido } from '../../../../util/validacoes';
import { CONDUTAS, RISCOS } from '../../../constantes/hospital';
import { Consulta, FichaAtendimento, ItemFila, StatusAtendimento } from '../../../model/atendimento';
import { horaOuDia, idade } from '../../../util/tempo';
import { AtendimentoService } from '../atendimento.service';
import { FilaComponent } from '../components/fila/fila.component';
import { HistoricoComponent } from '../components/historico/historico.component';

const CHAVE_LOCAL = 'gestao-saude.local-consulta';

// Fila e atendimento do médico na mesma tela
@Component({
  selector: 'app-consulta',
  imports: [DecimalPipe, ErroCampoDirective, FilaComponent, FormsModule, HistoricoComponent, NgFor, NgIf],
  templateUrl: './consulta.component.html',
})
export class ConsultaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  esperando: StatusAtendimento[] = ['AGUARDANDO_MEDICO'];
  observando: StatusAtendimento[] = ['EM_OBSERVACAO'];
  condutas = CONDUTAS;
  idade = idade;
  horaOuDia = horaOuDia;
  risco = (valor: string | null) => RISCOS.find((r) => r.valor === valor);

  // Aparece na TV; o navegador lembra a sala deste computador
  local = localStorage.getItem(CHAVE_LOCAL) ?? 'Consultório 1';

  carregando = true;
  ficha: FichaAtendimento | null = null;
  consulta: Consulta | null = null;
  campos: CamposComErro = {};
  salvando = false;

  ngOnInit(): void {
    // Recarregou a página no meio de um atendimento: volta para ele
    this.atendimentoService.consultaAtual().subscribe({
      next: (ficha) => {
        this.abrir(ficha);
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
      },
    });
  }

  chamarProximo(): void {
    this.iniciar((local) => this.atendimentoService.chamarProximo(local));
  }

  atender(item: ItemFila): void {
    this.iniciar((local) => this.atendimentoService.atender(item.id, local));
  }

  chamarDeNovo(): void {
    this.toast.limpar();
    this.atendimentoService.chamar(this.ficha!.id, this.local.trim()).subscribe({
      next: () => this.toast.sucesso(`Senha ${this.ficha?.senha} chamada de novo.`),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  localValido(): boolean {
    return preenchido(this.local);
  }

  // Encerrar exige o diagnóstico; observação e medicação não
  valido(): boolean {
    const c = this.consulta;
    return !!c?.conduta && preenchido(c.avaliacao) && (!this.encerra() || preenchido(c.diagnostico));
  }

  encerra(): boolean {
    return this.consulta?.conduta === 'ALTA' || this.consulta?.conduta === 'TRANSFERENCIA';
  }

  ajudaConduta(): string {
    return CONDUTAS.find((c) => c.valor === this.consulta?.conduta)?.ajuda ?? 'Escolha o próximo passo do paciente';
  }

  concluir(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.atendimentoService.concluir(this.ficha!.id, this.consulta!).subscribe({
      next: () => {
        this.toast.sucesso(this.encerra() ? `Atendimento da senha ${this.ficha!.senha} encerrado.`
          : `Senha ${this.ficha!.senha} em observação.`);
        this.salvando = false;
        this.abrir(null);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  private iniciar(chamar: (local: string) => Observable<FichaAtendimento>): void {
    if (!this.localValido() || this.salvando) {
      return;
    }
    localStorage.setItem(CHAVE_LOCAL, this.local.trim());
    this.salvando = true;
    this.toast.limpar();
    chamar(this.local.trim()).subscribe({
      next: (ficha) => {
        this.abrir(ficha);
        this.salvando = false;
        window.scrollTo({ top: 0 });
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  // Na reavaliação, o que já foi escrito volta preenchido; a conduta é escolhida de novo
  private abrir(ficha: FichaAtendimento | null): void {
    this.ficha = ficha;
    this.campos = {};
    this.consulta = ficha && {
      avaliacao: ficha.avaliacao ?? '', diagnostico: ficha.diagnostico, cid: ficha.cid, orientacoes: ficha.orientacoes, conduta: null,
    };
  }
}
