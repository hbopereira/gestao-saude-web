import { Component, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { preenchido, textoMudou } from '../../../../../util/validacoes';
import { CONDUTAS, RISCOS } from '../../../../constantes/hospital';
import { ImpressaoAlta } from '../../../../model/alta';
import { Consulta, FichaAtendimento, SituacaoAmbulancia } from '../../../../model/atendimento';
import { SituacaoExames } from '../../../../model/exame';
import { Medicacao } from '../../../../model/medicacao';
import { altaValida, novaAlta, novaTransferencia, novoObito, transferenciaValida } from '../../../../util/conduta';
import { horaOuDia, idade } from '../../../../util/tempo';
import { DocumentosAtendimentoComponent } from '../../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { AvisoExamesComponent } from '../../../exame/components/aviso-exames/aviso-exames.component';
import { ExamesAtendimentoComponent } from '../../../exame/components/exames-atendimento/exames-atendimento.component';
import { ListaMedicacaoComponent } from '../../../medicacao/components/lista-medicacao/lista-medicacao.component';
import { FiltroMedicacao, MedicacaoService } from '../../../medicacao/medicacao.service';
import { AtendimentoService } from '../../atendimento.service';
import { AltaComponent } from '../../../../templates/alta/alta.component';
import { HistoricoComponent } from '../../../../templates/historico/historico.component';
import { ObitoComponent } from '../../../../templates/obito/obito.component';
import { PrescricaoComponent } from '../prescricao/prescricao.component';
import { SinaisFichaComponent } from '../sinais-ficha/sinais-ficha.component';
import { TransferenciaComponent } from '../../../../templates/transferencia/transferencia.component';

// O paciente que está com o médico: o que ele escreve, pede e decide até concluir
@Component({
  selector: 'app-ficha-consulta',
  imports: [AltaComponent, AvisoExamesComponent, DocumentosAtendimentoComponent, ErroCampoDirective, EstornoComponent, ExamesAtendimentoComponent, FormsModule,
    HistoricoComponent, ListaMedicacaoComponent, NgFor, NgIf, NgTemplateOutlet, ObitoComponent, PrescricaoComponent, SinaisFichaComponent, TransferenciaComponent],
  templateUrl: './ficha-consulta.component.html',
  styleUrl: './ficha-consulta.component.css',
})
export class FichaConsultaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private medicacaoService = inject(MedicacaoService);
  private toast = inject(ToastService);

  private listaMedicacao = viewChild(ListaMedicacaoComponent);
  private prescricao = viewChild(PrescricaoComponent);
  private alta = viewChild(AltaComponent);

  ficha = input.required<FichaAtendimento>();
  // Receita e pedido de exame, ou um documento do paciente: quem mostra a folha é a tela
  imprimir = output<ImpressaoAlta>();
  documento = output<number>();
  // Leva o que é para imprimir, se o médico pediu
  concluida = output<ImpressaoAlta | null>();

  condutas = CONDUTAS;
  idade = idade;
  horaOuDia = horaOuDia;
  risco = (valor: string | null) => RISCOS.find((r) => r.valor === valor);

  consulta!: Consulta;
  campos: CamposComErro = {};
  salvando = false;
  exames: SituacaoExames | null = null;

  // Na reavaliação: o que já foi prescrito e a ambulância já pedida
  jaPrescrito: FiltroMedicacao | null = null;
  ambulancia: SituacaoAmbulancia | null = null;
  suspendendo: Medicacao | null = null;
  salvandoSuspensao = false;
  erroSuspensao = '';

  constructor() {
    avisarAoSair(() => this.mudou());
  }

  // Na reavaliação, o que já foi escrito volta preenchido; a conduta é escolhida de novo
  ngOnInit(): void {
    const ficha = this.ficha();
    this.consulta = {
      avaliacao: ficha.avaliacao ?? '', diagnostico: ficha.diagnostico, cid: ficha.cid, orientacoes: ficha.orientacoes, conduta: null,
      medicacoes: [], transferencia: novaTransferencia(ficha.transferenciaDestino ?? ''), alta: novaAlta(), obito: novoObito(),
    };
    // Só quem já passou por um médico tem conduta anterior
    this.jaPrescrito = ficha.conduta ? { atendimentoId: ficha.id } : null;
    if (ficha.pedidoAmbulanciaId) {
      this.carregarAmbulancia(ficha.id);
    }
  }

  private mudou(): boolean {
    const c = this.consulta;
    const f = this.ficha();
    return !!c.conduta || textoMudou(c.avaliacao, f.avaliacao) || textoMudou(c.diagnostico, f.diagnostico) || textoMudou(c.cid, f.cid)
      || textoMudou(c.orientacoes, f.orientacoes);
  }

  // Encerrar exige o diagnóstico; observação e medicação não
  valido(): boolean {
    const c = this.consulta;
    return !!c.conduta && preenchido(c.avaliacao) && (!this.exigeDiagnostico() || preenchido(c.diagnostico))
      && (c.conduta !== 'MEDICACAO' || (c.medicacoes.length > 0 && !this.prescricao()?.emEdicao()))
      && (c.conduta !== 'TRANSFERENCIA' || transferenciaValida(c.transferencia))
      && (c.conduta !== 'OBITO' || !!c.obito.em)
      && (c.conduta !== 'ALTA' || (altaValida(c.alta) && !this.alta()?.emEdicao()));
  }

  // O que ainda impede concluir, para o botão desligado não ficar sem explicação
  falta(): string {
    const c = this.consulta;
    if (this.valido()) {
      return '';
    }
    if (!c.conduta) {
      return 'Escolha o próximo passo do paciente.';
    }
    if (!preenchido(c.avaliacao)) {
      return 'Falta a avaliação.';
    }
    if (this.exigeDiagnostico() && !preenchido(c.diagnostico)) {
      return 'Falta o diagnóstico.';
    }
    switch (c.conduta) {
      case 'MEDICACAO': return this.prescricao()?.emEdicao() ? 'Falta adicionar o medicamento que está nos campos.' : 'Adicione o medicamento.';
      case 'TRANSFERENCIA': return preenchido(c.transferencia.destino) ? 'Informe o dia e a hora da saída.' : 'Informe para onde o paciente vai.';
      case 'OBITO': return 'Informe a data e a hora do óbito.';
      default: return this.faltaNaAlta();
    }
  }

  private faltaNaAlta(): string {
    const a = this.consulta.alta;
    return this.alta()?.emEdicao() ? 'Falta adicionar à receita o medicamento que está nos campos.'
      : !a.volta ? 'Responda se o paciente precisa voltar.'
        : a.volta === 'POSTO' && !a.unidadeSaudeId ? 'Escolha o posto.' : 'Informe até quando o paciente deve voltar.';
  }

  exigeDiagnostico(): boolean {
    return ['ALTA', 'TRANSFERENCIA', 'INTERNACAO', 'OBITO'].includes(this.consulta.conduta ?? '');
  }

  rotuloConcluir(): string {
    const c = this.consulta;
    return c.conduta === 'MEDICACAO' ? 'Enviar para a enfermagem' : c.conduta === 'INTERNACAO' ? 'Pedir internação'
      : c.conduta === 'OBITO' ? 'Registrar óbito'
      : c.conduta === 'TRANSFERENCIA' && !c.transferencia.externa ? 'Pedir ambulância' : 'Concluir';
  }

  // O que o paciente leva no papel; vazio quando não há nada para imprimir
  papeisDaAlta(): string {
    return [this.consulta.alta.receita.length ? 'receita' : '', this.exames?.paraDepois ? 'pedido de exame' : ''].filter(Boolean).join(' e ');
  }

  private textoConcluido(): string {
    const c = this.consulta;
    const senha = this.ficha().senha;
    switch (c.conduta) {
      case 'MEDICACAO': return `Medicação da senha ${senha} enviada para a enfermagem.`;
      case 'ALTA': return `Alta da senha ${senha} registrada.${c.alta.receita.length ? ' A farmácia já recebeu a receita.' : ''}`;
      case 'INTERNACAO': return `Internação da senha ${senha} pedida. O paciente está na tela Leitos.`;
      case 'OBITO': return `Óbito de ${this.ficha().paciente.nome} registrado.`;
      case 'OBSERVACAO': return `Senha ${senha} em observação.`;
      case 'TRANSFERENCIA': return c.transferencia.externa ? `Atendimento da senha ${senha} encerrado.`
        : `Transferência da senha ${senha} pedida ao transporte.`;
      default: return `Atendimento da senha ${senha} encerrado.`;
    }
  }

  abrirSuspensao(medicacao: Medicacao): void {
    this.erroSuspensao = '';
    this.suspendendo = medicacao;
  }

  suspender(motivo: string): void {
    this.salvandoSuspensao = true;
    this.erroSuspensao = '';
    this.medicacaoService.suspender(this.suspendendo!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`${this.suspendendo!.medicamento} suspenso.`);
        this.salvandoSuspensao = false;
        this.suspendendo = null;
        this.listaMedicacao()?.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroSuspensao = textoErro(e);
        this.salvandoSuspensao = false;
      },
    });
  }

  ajudaConduta(): string {
    return CONDUTAS.find((c) => c.valor === this.consulta.conduta)?.ajuda ?? '';
  }

  concluir(imprimir = false): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.atendimentoService.concluir(this.ficha().id, this.consulta).subscribe({
      next: () => {
        this.toast.sucesso(this.textoConcluido());
        this.salvando = false;
        this.concluida.emit(imprimir
          ? { atendimentoId: this.ficha().id, receita: this.consulta.alta.receita.length > 0, exames: !!this.exames?.paraDepois } : null);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  // Repetir os mesmos dados mantém o pedido; por isso os campos voltam como foram enviados
  private carregarAmbulancia(id: number): void {
    this.atendimentoService.ambulancia(id).subscribe({
      next: (situacao) => {
        if (situacao) {
          this.ambulancia = situacao;
          this.consulta.transferencia = { ...situacao.necessidades, externa: false };
        }
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }
}
