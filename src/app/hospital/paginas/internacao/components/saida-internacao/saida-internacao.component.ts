import { Component, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido } from '../../../../../util/validacoes';
import { ImpressaoAlta } from '../../../../model/alta';
import { Conduta, Consulta, SituacaoAmbulancia } from '../../../../model/atendimento';
import { SituacaoExames } from '../../../../model/exame';
import { FichaInternacao } from '../../../../model/internacao';
import { altaValida, novaAlta, novaTransferencia, novoObito, transferenciaValida } from '../../../../util/conduta';
import { AvisoExamesComponent } from '../../../exame/components/aviso-exames/aviso-exames.component';
import { AtendimentoService } from '../../../pronto-atendimento/atendimento.service';
import { AltaComponent } from '../../../pronto-atendimento/components/alta/alta.component';
import { ObitoComponent } from '../../../pronto-atendimento/components/obito/obito.component';
import { TransferenciaComponent } from '../../../pronto-atendimento/components/transferencia/transferencia.component';
import { InternacaoService } from '../../internacao.service';

const SAIDAS: { valor: Conduta; descricao: string; icone: string; ajuda: string }[] = [
  { valor: 'ALTA', descricao: 'Alta', icone: 'bi-house-check', ajuda: 'O paciente vai para casa, com receita e retorno se precisar' },
  { valor: 'TRANSFERENCIA', descricao: 'Transferir', icone: 'bi-truck-front', ajuda: 'O leito fica livre quando a ambulância sair' },
  { valor: 'EVASAO', descricao: 'Saiu sem alta', icone: 'bi-door-open', ajuda: 'O paciente foi embora sem a alta do médico' },
  { valor: 'OBITO', descricao: 'Óbito', icone: 'bi-file-earmark-text', ajuda: 'Encerra a internação' },
];

// Como o paciente deixa o leito. Usa a mesma receita, retorno e ambulância do pronto-atendimento
@Component({
  selector: 'app-saida-internacao',
  imports: [AltaComponent, AvisoExamesComponent, ErroCampoDirective, FormsModule, NgFor, NgIf, ObitoComponent, TransferenciaComponent],
  templateUrl: './saida-internacao.component.html',
})
export class SaidaInternacaoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  ficha = input.required<FichaInternacao>();
  exames = input<SituacaoExames | null>(null);
  examesMudaram = output<void>();
  // O que imprimir, ou nada
  registrada = output<ImpressaoAlta | null>();
  fechada = output<void>();

  private alta = viewChild(AltaComponent);

  saidas = SAIDAS;
  saida!: Consulta;
  ambulancia: SituacaoAmbulancia | null = null;
  campos: CamposComErro = {};
  salvando = false;

  constructor() {
    avisarAoSair(() => !!this.saida.conduta);
  }

  ngOnInit(): void {
    const f = this.ficha();
    this.saida = {
      avaliacao: '', diagnostico: f.diagnostico, cid: f.cid, orientacoes: null, conduta: null, medicacoes: [],
      transferencia: novaTransferencia(f.transferenciaDestino ?? ''), alta: novaAlta(), obito: novoObito(),
    };
    if (f.pedidoAmbulanciaId) {
      this.atendimentoService.ambulancia(f.atendimentoId).subscribe({
        next: (situacao) => {
          if (situacao) {
            this.ambulancia = situacao;
            this.saida.transferencia = { ...situacao.necessidades, externa: false };
          }
        },
        error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
      });
    }
  }

  ajuda(): string {
    return this.saidas.find((s) => s.valor === this.saida.conduta)?.ajuda ?? 'Escolha como o paciente vai sair';
  }

  // O que ainda impede, para o botão desligado não ficar sem explicação
  falta(): string {
    const s = this.saida;
    return !s.conduta ? '' : !preenchido(s.avaliacao) ? 'Falta o resumo da internação.'
      : s.conduta !== 'EVASAO' && !preenchido(s.diagnostico) ? 'Falta o diagnóstico.'
        : s.conduta === 'OBITO' && !s.obito.em ? 'Informe a data e a hora do óbito.'
        : s.conduta === 'TRANSFERENCIA' && !transferenciaValida(s.transferencia) ? 'Informe para onde e quando o paciente vai.'
          : s.conduta === 'ALTA' && this.alta()?.emEdicao() ? 'Falta adicionar à receita o medicamento que está nos campos.'
            : s.conduta === 'ALTA' && !altaValida(s.alta) ? 'Informe se o paciente precisa voltar, onde e até quando.' : '';
  }

  valido(): boolean {
    return !!this.saida.conduta && !this.falta() && !this.salvando;
  }

  papeisDaAlta(): string {
    return [this.saida.alta.receita.length ? 'receita' : '', this.exames()?.paraDepois ? 'pedido de exame' : ''].filter(Boolean).join(' e ');
  }

  rotulo(): string {
    const s = this.saida;
    return s.conduta === 'ALTA' ? 'Só dar alta' : s.conduta === 'TRANSFERENCIA' && !s.transferencia.externa ? 'Pedir ambulância'
      : s.conduta === 'OBITO' ? 'Registrar óbito' : 'Registrar saída';
  }

  confirmar(imprimir = false): void {
    if (!this.valido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.internacaoService.darSaida(this.ficha().id, this.saida).subscribe({
      next: () => {
        const s = this.saida;
        this.toast.sucesso(s.conduta === 'TRANSFERENCIA' && !s.transferencia.externa
          ? 'Ambulância pedida. O leito fica livre quando ela sair com o paciente.'
          : `Saída de ${this.ficha().pacienteNome} registrada. O leito foi para a limpeza.`);
        this.registrada.emit(imprimir
          ? { atendimentoId: this.ficha().atendimentoId, receita: s.alta.receita.length > 0, exames: !!this.exames()?.paraDepois } : null);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }
}
