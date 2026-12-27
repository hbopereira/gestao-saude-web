import { Component, OnInit, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ADMIN, ENFERMAGEM, MEDICO } from '../../../../constantes/perfis';
import { AuthService } from '../../../../seguranca/auth.service';
import { EstornoComponent } from '../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { hoje, preenchido } from '../../../../util/validacoes';
import { ImpressaoAlta } from '../../../model/alta';
import { SituacaoExames } from '../../../model/exame';
import { Dia, FichaInternacao, Prescricao } from '../../../model/internacao';
import { TipoFolha } from '../../../model/impresso';
import { diaInternacao, textoPrescricao } from '../../../util/internacao';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { horaOuDia, idade } from '../../../util/tempo';
import { DocumentoImpressoComponent } from '../../documento/components/documento-impresso/documento-impresso.component';
import { DocumentosAtendimentoComponent } from '../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { ExamesAtendimentoComponent } from '../../exame/components/exames-atendimento/exames-atendimento.component';
import { ListaMedicacaoComponent } from '../../medicacao/components/lista-medicacao/lista-medicacao.component';
import { FiltroMedicacao } from '../../medicacao/medicacao.service';
import { HistoricoComponent } from '../../pronto-atendimento/components/historico/historico.component';
import { ImpressosAltaComponent } from '../../pronto-atendimento/components/impressos-alta/impressos-alta.component';
import { EscolherLeitoComponent } from '../components/escolher-leito/escolher-leito.component';
import { FolhaInternacaoComponent } from '../components/folha-internacao/folha-internacao.component';
import { LiquidosComponent } from '../components/liquidos/liquidos.component';
import { MedirSinaisComponent } from '../components/medir-sinais/medir-sinais.component';
import { PrescricaoDiaComponent } from '../components/prescricao-dia/prescricao-dia.component';
import { RegistrosComponent } from '../components/registros/registros.component';
import { SaidaInternacaoComponent } from '../components/saida-internacao/saida-internacao.component';
import { InternacaoService } from '../internacao.service';

// A ficha do internado: o médico registra o dia e prescreve; a enfermagem mede e troca de leito
@Component({
  selector: 'app-internado',
  imports: [DatePipe, DocumentoImpressoComponent, DocumentosAtendimentoComponent, EscolherLeitoComponent, EstornoComponent, ExamesAtendimentoComponent,
    FolhaInternacaoComponent, FormsModule, HistoricoComponent, ImpressosAltaComponent, LiquidosComponent, ListaMedicacaoComponent, MedirSinaisComponent, NgFor, NgIf, PaginacaoComponent,
    PrescricaoDiaComponent, RegistrosComponent, RouterLink, SaidaInternacaoComponent],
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
  private prescricaoDia = viewChild(PrescricaoDiaComponent);

  ehMedico = this.auth.temPerfil([ADMIN, MEDICO]);
  ehEnfermagem = this.auth.temPerfil([ADMIN, ENFERMAGEM]);

  ficha: FichaInternacao | null = null;
  filtroDoses: FiltroMedicacao = {};
  dia: Dia | null = null;
  horasSinais = [1, 2, 4, 6, 8, 12, 24];
  hoje = hoje();
  carregando = true;
  salvando = false;

  prescricoes = new ListaPaginada<Prescricao>((p, t) => this.internacaoService.prescricoes(this.id, p, t), 10);
  suspendendo: Prescricao | null = null;
  erroSuspensao = '';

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
  textoPrescricao = textoPrescricao;
  porId = (_: number, item: { id: number }) => item.id;

  ngOnInit(): void {
    this.filtroDoses = {};
    this.carregar(true);
    this.prescricoes.carregar();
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

  // Alta prevista que já passou: precisa de uma data nova ou de ficar vazia
  altaVencida(): boolean {
    return !!this.dia?.altaPrevista && this.dia.altaPrevista < this.hoje;
  }

  mudouODia(): boolean {
    const d = this.dia!;
    const f = this.ficha!;
    return preenchido(d.evolucao) || d.prescricoes.length > 0 || d.cuidados.trim() !== (f.cuidados ?? '')
      || d.sinaisCadaHoras !== f.sinaisCadaHoras || (d.altaPrevista || null) !== f.altaPrevista;
  }

  diaValido(): boolean {
    return !this.salvando && !this.altaVencida() && this.mudouODia() && !this.prescricaoDia()?.emEdicao();
  }

  salvarDia(): void {
    if (!this.diaValido()) {
      return;
    }
    this.executar(this.internacaoService.salvarDia(this.id, this.dia!), 'Salvo. A enfermagem já vê o que mudou.', () => {
      this.carregar(true);
      this.atualizarListas();
    });
  }

  suspender(motivo: string): void {
    this.salvando = true;
    this.erroSuspensao = '';
    this.internacaoService.suspenderPrescricao(this.suspendendo!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`${this.suspendendo!.medicamento} suspenso. As próximas doses saíram da lista da enfermagem.`);
        this.salvando = false;
        this.suspendendo = null;
        this.atualizarListas();
      },
      error: (e: HttpErrorResponse) => {
        this.erroSuspensao = textoErro(e);
        this.salvando = false;
      },
    });
  }

  abrirSuspensao(prescricao: Prescricao): void {
    this.erroSuspensao = '';
    this.suspendendo = prescricao;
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

  private atualizarListas(): void {
    this.prescricoes.carregar();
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
