import { Component, OnInit, inject, viewChild } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { EstornoComponent } from '../../../../templates/estorno/estorno.component';
import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../util/erros';
import { preenchido } from '../../../../util/validacoes';
import { CONDUTAS, RISCOS } from '../../../constantes/hospital';
import { ImpressaoAlta, ItemSaida } from '../../../model/alta';
import { Consulta, FichaAtendimento, ItemFila, SituacaoAmbulancia, StatusAtendimento } from '../../../model/atendimento';
import { SituacaoExames } from '../../../model/exame';
import { Medicacao } from '../../../model/medicacao';
import { altaValida, novaAlta, novaTransferencia, novoObito, transferenciaValida } from '../../../util/conduta';
import { horaOuDia, idade } from '../../../util/tempo';
import { DocumentoImpressoComponent } from '../../documento/components/documento-impresso/documento-impresso.component';
import { DocumentosAtendimentoComponent } from '../../documento/components/documentos-atendimento/documentos-atendimento.component';
import { AvisoExamesComponent } from '../../exame/components/aviso-exames/aviso-exames.component';
import { ExamesAtendimentoComponent } from '../../exame/components/exames-atendimento/exames-atendimento.component';
import { ListaMedicacaoComponent } from '../../medicacao/components/lista-medicacao/lista-medicacao.component';
import { FiltroMedicacao, MedicacaoService } from '../../medicacao/medicacao.service';
import { AtendimentoService } from '../atendimento.service';
import { AltaComponent } from '../components/alta/alta.component';
import { AssumirComponent } from '../components/assumir/assumir.component';
import { DeclaracaoObitoComponent } from '../components/declaracao-obito/declaracao-obito.component';
import { FilaComponent } from '../components/fila/fila.component';
import { HistoricoComponent } from '../components/historico/historico.component';
import { ImpressosAltaComponent } from '../components/impressos-alta/impressos-alta.component';
import { ObitoComponent } from '../components/obito/obito.component';
import { PrescricaoComponent } from '../components/prescricao/prescricao.component';
import { SaidasComponent } from '../components/saidas/saidas.component';
import { TransferenciaComponent } from '../components/transferencia/transferencia.component';

const CHAVE_LOCAL = 'gestao-saude.local-consulta';

// Fila e atendimento do médico na mesma tela
@Component({
  selector: 'app-consulta',
  imports: [AltaComponent, AssumirComponent, AvisoExamesComponent, DecimalPipe, DeclaracaoObitoComponent, DocumentoImpressoComponent, DocumentosAtendimentoComponent, ErroCampoDirective,
    EstornoComponent, ExamesAtendimentoComponent, FilaComponent, FormsModule, HistoricoComponent, ImpressosAltaComponent, ListaMedicacaoComponent, NgFor, NgIf, ObitoComponent,
    PrescricaoComponent, RouterLink, SaidasComponent, TransferenciaComponent],
  templateUrl: './consulta.component.html',
})
export class ConsultaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private medicacaoService = inject(MedicacaoService);
  private toast = inject(ToastService);

  private listaMedicacao = viewChild(ListaMedicacaoComponent);
  private prescricao = viewChild(PrescricaoComponent);
  private alta = viewChild(AltaComponent);
  private saidas = viewChild(SaidasComponent);

  esperando: StatusAtendimento[] = ['AGUARDANDO_MEDICO'];
  atendendo: StatusAtendimento[] = ['EM_ATENDIMENTO'];
  observando: StatusAtendimento[] = ['EM_OBSERVACAO', 'AGUARDANDO_AMBULANCIA'];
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

  // Na reavaliação: o que já foi prescrito e a ambulância já pedida
  jaPrescrito: FiltroMedicacao | null = null;
  ambulancia: SituacaoAmbulancia | null = null;
  suspendendo: Medicacao | null = null;
  // Paciente de outro médico, esperando a confirmação
  assumindo: ItemFila | null = null;
  salvandoSuspensao = false;
  erroSuspensao = '';

  // Receita e pedido de exame na tela para imprimir
  imprimindo: ImpressaoAlta | null = null;
  // Atestado, comparecimento ou encaminhamento na tela para imprimir
  documento: number | null = null;
  // Quem já saiu e voltou para pedir um documento, ou espera a declaração de óbito
  documentosDe: ItemSaida | null = null;
  declarando: ItemSaida | null = null;
  exames: SituacaoExames | null = null;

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

  // Encerrar exige o diagnóstico; observação e medicação não
  valido(): boolean {
    const c = this.consulta;
    return !!c?.conduta && preenchido(c.avaliacao) && (!this.exigeDiagnostico() || preenchido(c.diagnostico))
      && (c.conduta !== 'MEDICACAO' || (c.medicacoes.length > 0 && !this.prescricao()?.emEdicao()))
      && (c.conduta !== 'TRANSFERENCIA' || transferenciaValida(c.transferencia))
      && (c.conduta !== 'OBITO' || !!c.obito.em)
      && (c.conduta !== 'ALTA' || (altaValida(c.alta) && !this.alta()?.emEdicao()));
  }

  // O que ainda impede a alta, para o botão desligado não ficar sem explicação
  faltaNaAlta(): string {
    const c = this.consulta;
    if (c?.conduta !== 'ALTA' || this.valido()) {
      return '';
    }
    const a = c.alta;
    return !preenchido(c.avaliacao) ? 'Falta a avaliação.' : !preenchido(c.diagnostico) ? 'Falta o diagnóstico.'
      : this.alta()?.emEdicao() ? 'Falta adicionar à receita o medicamento que está nos campos.'
        : !a.volta ? 'Responda se o paciente precisa voltar.'
          : a.volta === 'POSTO' && !a.unidadeSaudeId ? 'Escolha o posto.' : 'Informe até quando o paciente deve voltar.';
  }

  exigeDiagnostico(): boolean {
    return ['ALTA', 'TRANSFERENCIA', 'INTERNACAO', 'OBITO'].includes(this.consulta?.conduta ?? '');
  }

  rotuloConcluir(): string {
    const c = this.consulta;
    return c?.conduta === 'MEDICACAO' ? 'Enviar para a enfermagem' : c?.conduta === 'INTERNACAO' ? 'Pedir internação'
      : c?.conduta === 'OBITO' ? 'Registrar óbito'
      : c?.conduta === 'TRANSFERENCIA' && !c.transferencia.externa ? 'Pedir ambulância' : 'Concluir';
  }

  // O que o paciente leva no papel; vazio quando não há nada para imprimir
  papeisDaAlta(): string {
    return [this.consulta?.alta.receita.length ? 'receita' : '', this.exames?.paraDepois ? 'pedido de exame' : ''].filter(Boolean).join(' e ');
  }

  private textoConcluido(): string {
    const c = this.consulta!;
    const senha = this.ficha!.senha;
    switch (c.conduta) {
      case 'MEDICACAO': return `Medicação da senha ${senha} enviada para a enfermagem.`;
      case 'ALTA': return `Alta da senha ${senha} registrada.${c.alta.receita.length ? ' A farmácia já recebeu a receita.' : ''}`;
      case 'INTERNACAO': return `Internação da senha ${senha} pedida. O paciente está na tela Leitos.`;
      case 'OBITO': return `Óbito de ${this.ficha!.paciente.nome} registrado.`;
      case 'OBSERVACAO': return `Senha ${senha} em observação.`;
      case 'TRANSFERENCIA': return c.transferencia.externa ? `Atendimento da senha ${senha} encerrado.`
        : `Transferência da senha ${senha} pedida ao transporte.`;
      default: return `Atendimento da senha ${senha} encerrado.`;
    }
  }

  abrirDocumentos(saida: ItemSaida): void {
    this.documentosDe = saida;
    window.scrollTo({ top: 0 });
  }

  declaracaoSalva(): void {
    this.declarando = null;
    this.saidas()?.carregar();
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
    return CONDUTAS.find((c) => c.valor === this.consulta?.conduta)?.ajuda ?? 'Escolha o próximo passo do paciente';
  }

  concluir(imprimir = false): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    this.atendimentoService.concluir(this.ficha!.id, this.consulta!).subscribe({
      next: () => {
        this.toast.sucesso(this.textoConcluido());
        this.salvando = false;
        this.imprimindo = imprimir
          ? { atendimentoId: this.ficha!.id, receita: this.consulta!.alta.receita.length > 0, exames: !!this.exames?.paraDepois } : null;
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
    this.documentosDe = null;
    this.exames = null;
    this.consulta = ficha && {
      avaliacao: ficha.avaliacao ?? '', diagnostico: ficha.diagnostico, cid: ficha.cid, orientacoes: ficha.orientacoes, conduta: null,
      medicacoes: [], transferencia: novaTransferencia(ficha.transferenciaDestino ?? ''), alta: novaAlta(), obito: novoObito(),
    };
    // Só quem já passou por um médico tem conduta anterior
    this.jaPrescrito = ficha?.conduta ? { atendimentoId: ficha.id } : null;
    this.ambulancia = null;
    if (ficha?.pedidoAmbulanciaId) {
      this.carregarAmbulancia(ficha.id);
    }
  }

  // Repetir os mesmos dados mantém o pedido; por isso os campos voltam como foram enviados
  private carregarAmbulancia(id: number): void {
    this.atendimentoService.ambulancia(id).subscribe({
      next: (situacao) => {
        if (this.ficha?.id === id && situacao) {
          this.ambulancia = situacao;
          this.consulta!.transferencia = { ...situacao.necessidades, externa: false };
        }
      },
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }
}
