import { Component, OnInit, inject, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ADMIN, ENFERMAGEM, MEDICO } from '../../../../constantes/perfis';
import { AuthService } from '../../../../seguranca/auth.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { ImpressaoAlta } from '../../../model/alta';
import { SituacaoExames } from '../../../model/exame';
import { Dia, FichaInternacao } from '../../../model/internacao';
import { Medicacao } from '../../../model/medicacao';
import { TipoFolha } from '../model/impresso';
import { diaInternacao } from '../util/internacao';
import { horaOuDia, idade } from '../../../util/tempo';
import { DocumentoImpressoComponent } from '../../documento/components/documento-impresso/documento-impresso.component';
import { DocumentosAtendimentoComponent } from '../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { ExamesAtendimentoComponent } from '../../exame/components/exames-atendimento/exames-atendimento.component';
import { DesfazerAplicacaoComponent } from '../../medicacao/components/desfazer-aplicacao/desfazer-aplicacao.component';
import { ListaMedicacaoComponent } from '../../medicacao/components/lista-medicacao/lista-medicacao.component';
import { FiltroMedicacao } from '../../medicacao/medicacao.service';
import { HistoricoComponent } from '../../../templates/historico/historico.component';
import { ImpressosAltaComponent } from '../../../templates/impressos-alta/impressos-alta.component';
import { DiaInternacaoComponent } from '../components/dia-internacao/dia-internacao.component';
import { EscolherLeitoComponent } from '../components/escolher-leito/escolher-leito.component';
import { FolhaInternacaoComponent } from '../components/folha-internacao/folha-internacao.component';
import { LiquidosComponent } from '../components/liquidos/liquidos.component';
import { MedirSinaisComponent } from '../components/medir-sinais/medir-sinais.component';
import { PrescricoesValendoComponent } from '../components/prescricoes-valendo/prescricoes-valendo.component';
import { RegistrosComponent } from '../components/registros/registros.component';
import { SaidaInternacaoComponent } from '../components/saida-internacao/saida-internacao.component';
import { InternacaoService } from '../internacao.service';

// A ficha do internado: o médico registra o dia e prescreve; a enfermagem mede e troca de leito
@Component({
  selector: 'app-internado',
  imports: [DesfazerAplicacaoComponent, DiaInternacaoComponent, DocumentoImpressoComponent, DocumentosAtendimentoComponent, EscolherLeitoComponent, ExamesAtendimentoComponent, FolhaInternacaoComponent,
    HistoricoComponent, ImpressosAltaComponent, LiquidosComponent, ListaMedicacaoComponent, MedirSinaisComponent, NgIf, PrescricoesValendoComponent, RegistrosComponent, RouterLink,
    SaidaInternacaoComponent],
  templateUrl: './internado.component.html',
})
export class InternadoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private auth = inject(AuthService);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  private registros = viewChild(RegistrosComponent);
  private doses = viewChild(ListaMedicacaoComponent);
  private prescricoes = viewChild(PrescricoesValendoComponent);

  ehMedico = this.auth.temPerfil([ADMIN, MEDICO]);
  ehEnfermagem = this.auth.temPerfil([ADMIN, ENFERMAGEM]);

  ficha: FichaInternacao | null = null;
  filtroDoses: FiltroMedicacao = {};
  dia: Dia | null = null;
  carregando = true;
  salvando = false;

  desfazendo: Medicacao | null = null;
  medindo = false;
  trocandoLeito = false;
  saindo = false;
  // O que está na tela para imprimir: a receita e o pedido de exame, uma folha da pasta ou um documento do paciente
  imprimindo: ImpressaoAlta | null = null;
  folha: TipoFolha | null = null;
  documento: number | null = null;
  exames: SituacaoExames | null = null;

  idade = idade;
  horaOuDia = horaOuDia;
  diaInternacao = diaInternacao;

  ngOnInit(): void {
    this.filtroDoses = {};
    this.carregar(true);
  }

  // preencher: o que o médico está digitando não se perde quando só o cabeçalho muda
  carregar(preencher = false): void {
    this.internacaoService.ficha(this.id).subscribe({
      next: (ficha) => {
        this.ficha = ficha;
        this.filtroDoses.atendimentoId = ficha.atendimentoId;
        if (preencher) {
          this.dia = {
            evolucao: '', cuidados: ficha.cuidados ?? '', sinaisCadaHoras: ficha.sinaisCadaHoras, altaPrevista: ficha.altaPrevista, prescricoes: [],
          };
        }
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
      },
    });
  }

  aberta(): boolean {
    return this.ficha?.status === 'INTERNADO' || this.ficha?.status === 'AGUARDANDO_LEITO';
  }

  diaSalvo(): void {
    this.carregar(true);
    this.atualizarListas();
  }

  cancelarPedido(): void {
    this.executar(this.internacaoService.cancelarPedido(this.id), 'Pedido de internação cancelado. O paciente voltou para a observação.',
      () => this.router.navigateByUrl('/hospital/leitos'));
  }

  cancelarTransferencia(): void {
    this.executar(this.internacaoService.cancelarTransferencia(this.id), 'Transferência cancelada. O transporte foi avisado.', () => this.carregar());
  }

  medido(): void {
    this.medindo = false;
    this.carregar();
    this.registros()?.carregar();
  }

  doseDesfeita(): void {
    this.desfazendo = null;
    this.atualizarListas();
  }

  leitoEscolhido(leito: string): void {
    this.trocandoLeito = false;
    this.toast.sucesso(`${this.ficha!.pacienteNome} está no ${leito}.`);
    this.carregar();
  }

  saidaRegistrada(impressao: ImpressaoAlta | null): void {
    this.saindo = false;
    this.imprimindo = impressao;
    this.carregar();
    this.atualizarListas();
  }

  atualizarListas(): void {
    this.prescricoes()?.carregar();
    this.registros()?.carregar();
    this.doses()?.carregar();
  }

  private executar(acao: Observable<void>, mensagem: string, depois: () => void): void {
    this.salvando = true;
    this.toast.limpar();
    acao.subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.salvando = false;
        depois();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
