import { Component, OnInit, inject, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { preenchido } from '../../../../util/validacoes';
import { ImpressaoAlta, ItemSaida } from '../../../model/alta';
import { FichaAtendimento, ItemFila, ResumoAtendimentos, StatusAtendimento } from '../../../model/atendimento';
import { DocumentoImpressoComponent } from '../../documento/components/documento-impresso/documento-impresso.component';
import { DocumentosAtendimentoComponent } from '../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { AtendimentoService } from '../atendimento.service';
import { AssumirComponent } from '../components/assumir/assumir.component';
import { DeclaracaoObitoComponent } from '../components/declaracao-obito/declaracao-obito.component';
import { FichaConsultaComponent } from '../components/ficha-consulta/ficha-consulta.component';
import { FilaComponent } from '../components/fila/fila.component';
import { ImpressosAltaComponent } from '../../../templates/impressos-alta/impressos-alta.component';
import { SaidasComponent } from '../components/saidas/saidas.component';

type Aba = 'esperando' | 'observacao' | 'outro' | 'saidas';

const CHAVE_LOCAL = 'gestao-saude.local-consulta';

// As filas do médico e, quando há um paciente com ele, a ficha do atendimento
@Component({
  selector: 'app-consulta',
  imports: [AssumirComponent, DeclaracaoObitoComponent, DocumentoImpressoComponent, DocumentosAtendimentoComponent, FichaConsultaComponent, FilaComponent, FormsModule,
    ImpressosAltaComponent, NgFor, NgIf, RouterLink, SaidasComponent],
  templateUrl: './consulta.component.html',
})
export class ConsultaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private toast = inject(ToastService);

  private saidas = viewChild(SaidasComponent);

  esperando: StatusAtendimento[] = ['AGUARDANDO_MEDICO'];
  atendendo: StatusAtendimento[] = ['EM_ATENDIMENTO'];
  observando: StatusAtendimento[] = ['EM_OBSERVACAO', 'AGUARDANDO_AMBULANCIA'];

  abas: { valor: Aba; descricao: string; total?: (r: ResumoAtendimentos) => number }[] = [
    { valor: 'esperando', descricao: 'Esperando médico', total: (r) => r.aguardandoMedico },
    { valor: 'observacao', descricao: 'Observação e ambulância', total: (r) => r.emObservacao + r.aguardandoAmbulancia },
    { valor: 'outro', descricao: 'Com outro médico', total: (r) => r.emAtendimento },
    { valor: 'saidas', descricao: 'Saídas desde ontem' },
  ];
  aba: Aba = 'esperando';
  resumo: ResumoAtendimentos | null = null;

  // Aparece na TV; o navegador lembra a sala deste computador
  local = localStorage.getItem(CHAVE_LOCAL) ?? 'Consultório 1';

  carregando = true;
  ficha: FichaAtendimento | null = null;
  salvando = false;

  // Paciente de outro médico, esperando a confirmação
  assumindo: ItemFila | null = null;

  // Receita e pedido de exame na tela para imprimir
  imprimindo: ImpressaoAlta | null = null;
  // Atestado, comparecimento ou encaminhamento na tela para imprimir
  documento: number | null = null;
  // Quem já saiu e voltou para pedir um documento, ou espera a declaração de óbito
  documentosDe: ItemSaida | null = null;
  declarando: ItemSaida | null = null;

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

  // Sem os totais as listas funcionam
  carregarResumo(): void {
    this.atendimentoService.resumo().subscribe({ next: (resumo) => (this.resumo = resumo), error: () => {} });
  }

  chamarProximo(): void {
    this.iniciar((local) => this.atendimentoService.chamarProximo(local));
  }

  atender(item: ItemFila): void {
    this.iniciar((local) => this.atendimentoService.atender(item.id, local));
  }

  abrirAssumir(item: ItemFila): void {
    this.toast.limpar();
    this.assumindo = item;
  }

  // Não chama na TV: o paciente pode já estar na sala. Se precisar, há o Chamar de novo
  assumiu(ficha: FichaAtendimento): void {
    this.assumindo = null;
    this.abrir(ficha);
    this.toast.sucesso(`Você assumiu o atendimento da senha ${ficha.senha}.`);
    window.scrollTo({ top: 0 });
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

  abrirDocumentos(saida: ItemSaida): void {
    this.documentosDe = saida;
    window.scrollTo({ top: 0 });
  }

  declaracaoSalva(): void {
    this.declarando = null;
    this.saidas()?.carregar();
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

  // Os impressos abrem por cima, e a tela já volta para as filas
  concluiu(impressao: ImpressaoAlta | null): void {
    this.imprimindo = impressao;
    this.abrir(null);
  }

  private abrir(ficha: FichaAtendimento | null): void {
    this.ficha = ficha;
    this.documentosDe = null;
    this.aba = 'esperando';
  }
}
