import { Component, OnInit, inject, input, output, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable, firstValueFrom } from 'rxjs';

import { BuscaSelectComponent } from '../../../../../templates/busca-select/busca-select.component';
import { ErroCampoDirective } from '../../../../../diretivas/erro-campo/erro-campo.directive';
import { avisarAoSair } from '../../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { agora, hoje, preenchido } from '../../../../../util/validacoes';
import { ENCAMINHAMENTOS_PAPEL } from '../../constantes/encaminhamentos-papel';
import { Classificacao, Conduta, FichaAtendimento, ItemFila, Medico } from '../../../../model/atendimento';
import { ExameFicha } from '../../../../model/exame';
import { MedicamentoPapel } from '../../../../model/medicacao';
import { novaTransferencia, transferenciaValida } from '../../../../util/conduta';
import { ExameService } from '../../../exame/exame.service';
import { AtendimentoService } from '../../atendimento.service';
import { TransferenciaComponent } from '../../../../templates/transferencia/transferencia.component';
import { classificacaoDaFicha, classificacaoValida } from '../../util/classificacao';
import { CamposClassificacaoComponent } from '../campos-classificacao/campos-classificacao.component';
import { ExamesFichaComponent } from '../exames-ficha/exames-ficha.component';
import { FaixaPacienteComponent } from '../faixa-paciente/faixa-paciente.component';
import { PrescricaoComponent } from '../prescricao/prescricao.component';

// O médico atendeu na folha: a enfermagem copia a ficha, de uma vez ou primeiro só os sinais
@Component({
  selector: 'app-digitar-ficha',
  imports: [BuscaSelectComponent, CamposClassificacaoComponent, ErroCampoDirective, ExamesFichaComponent, FaixaPacienteComponent, FormsModule, NgFor, NgIf,
    PrescricaoComponent, TransferenciaComponent],
  templateUrl: './digitar-ficha.component.html',
  styleUrls: ['../barra-concluir.css', './digitar-ficha.component.css'],
})
export class DigitarFichaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private exameService = inject(ExameService);
  private toast = inject(ToastService);

  private prescricao = viewChild(PrescricaoComponent);
  private examesDaFicha = viewChild(ExamesFichaComponent);

  item = input.required<ItemFila>();
  imprimir = output<void>();
  fechada = output<void>();

  ficha: FichaAtendimento | null = null;
  // Nula quando os sinais já estão digitados e não estão sendo corrigidos
  classificacao: Classificacao | null = null;
  diaClassificado = '';
  horaClassificado = '';
  // Da recepção direto ao médico: não há cor para copiar
  diretoAoMedico = false;

  medicoId: number | null = null;
  dia = '';
  hora = '';
  avaliacao = '';
  diagnostico = '';
  cid = '';
  medicamentos: MedicamentoPapel[] = [];
  exames: ExameFicha[] = [];
  conduta: Conduta | null = null;
  transferencia = novaTransferencia();
  campos: CamposComErro = {};
  salvando = false;
  // O atendimento já foi registrado
  enviandoArquivos = false;
  erro = '';

  encaminhamentos = ENCAMINHAMENTOS_PAPEL;
  hoje = hoje();
  diaChegada = '';
  buscarMedicos = (texto: string, pagina: number) => this.atendimentoService.medicos(texto, pagina);
  rotuloMedico = (m: Medico) => m.registroConselho ? `${m.nome} (${m.registroConselho})` : m.nome;

  // Como os dados estavam ao abrir
  private original = '';
  private originalMedico = '';

  constructor() {
    avisarAoSair(() => this.enviandoArquivos
      || !!this.ficha && !this.salvando && (this.sinaisDigitados() !== this.original || this.medicoComecado()));
  }

  ngOnInit(): void {
    // A ficha pode ser de outro dia
    this.diaChegada = this.dia = this.item().chegadaEm.slice(0, 10);
    this.originalMedico = this.parteDoMedico();
    this.abrir();
  }

  private abrir(): void {
    this.atendimentoService.ficha(this.item().id).subscribe({
      next: (f) => {
        this.ficha = f;
        this.classificacao = null;
        this.diretoAoMedico = false;
        this.salvando = false;
        if (!f.risco) {
          this.corrigirSinais();
        }
        this.original = this.sinaisDigitados();
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  private sinaisDigitados(): string {
    return JSON.stringify(this.classificacao && [this.classificacao, this.diaClassificado, this.horaClassificado, this.diretoAoMedico]);
  }

  private parteDoMedico(): string {
    return JSON.stringify([this.medicoId, this.dia, this.hora, this.avaliacao, this.diagnostico, this.cid, this.medicamentos, this.exames, this.conduta,
      this.transferencia]);
  }

  private medicoComecado(): boolean {
    return this.parteDoMedico() !== this.originalMedico || !!this.prescricao()?.emEdicao() || !!this.examesDaFicha()?.emEdicao();
  }

  get ajuda(): string {
    return this.encaminhamentos.find((e) => e.valor === this.conduta)?.ajuda ?? '';
  }

  examesSemResultado(): boolean {
    return this.exames.some((e) => e.situacao !== 'RESULTADO');
  }

  corrigirSinais(): void {
    // Sinais novos: a hora do sistema, que pode ser trocada pela que está na folha
    const quando = this.ficha!.classificadoEm ?? agora();
    this.diaClassificado = quando.slice(0, 10);
    this.horaClassificado = quando.slice(11, 16);
    this.classificacao = classificacaoDaFicha(this.ficha!);
  }

  classificacaoCompleta(): boolean {
    return classificacaoValida(this.classificacao) && !!this.diaClassificado && !!this.horaClassificado;
  }

  // Diz o que falta para registrar; vazio quando está completo
  falta(): string {
    if (this.diretoAoMedico && !preenchido(this.classificacao?.queixa)) {
      return 'Falta a queixa.';
    }
    if (!this.diretoAoMedico && this.classificacao && !this.classificacaoCompleta()) {
      return 'Falta a cor ou a hora da classificação.';
    }
    if (!this.medicoId || !this.dia || !this.hora || !preenchido(this.diagnostico)) {
      return 'Falta o médico, a hora ou o diagnóstico.';
    }
    if (this.prescricao()?.emEdicao()) {
      return 'Falta adicionar o medicamento que está nos campos.';
    }
    if (this.examesDaFicha()?.emEdicao()) {
      return 'Falta adicionar o exame que está nos campos.';
    }
    if (!this.conduta) {
      return 'Escolha o encaminhamento.';
    }
    return this.conduta === 'TRANSFERENCIA' && !transferenciaValida(this.transferencia) ? 'Complete os dados da transferência.' : '';
  }

  // Impressa, a folha vai para o médico com os sinais já preenchidos
  salvarSinais(imprimir = false): void {
    if (!this.classificacaoCompleta() || this.salvando) {
      return;
    }
    this.enviar(this.atendimentoService.classificar(this.item().id, this.sinais()!), `Sinais da senha ${this.item().senha} salvos.`,
      // O que já foi digitado do médico não se perde
      () => {
        if (imprimir) {
          this.imprimir.emit();
        }
        this.medicoComecado() ? this.abrir() : this.fechada.emit();
      });
  }

  salvar(): void {
    if (this.falta() || this.salvando) {
      return;
    }
    this.enviar(this.atendimentoService.registrarPapel(this.item().id, {
      medicoId: this.medicoId, atendidoEm: `${this.dia}T${this.hora}`, avaliacao: this.avaliacao.trim() || null,
      diagnostico: this.diagnostico.trim(), cid: this.cid.trim() || null, conduta: this.conduta,
      transferencia: this.conduta === 'TRANSFERENCIA' ? this.transferencia : null,
      classificacao: this.sinais(), diretoAoMedico: this.diretoAoMedico, medicamentos: this.medicamentos,
      exames: this.exames.map((e) => ({
        nome: e.nome, resultado: e.arquivos.length ? null : e.resultado, comArquivo: e.arquivos.length > 0,
        depoisDaAlta: e.situacao === 'DEPOIS', ondeFazer: e.ondeFazer,
      })),
    }), `Atendimento da senha ${this.item().senha} registrado.`, (ids) => this.enviarArquivos(ids));
  }

  // Cada exame só fica pronto com todos os arquivos dele. O que falhar continua na tela Exames, esperando o resultado
  private async enviarArquivos(ids: number[]): Promise<void> {
    this.enviandoArquivos = true;
    const faltou: string[] = [];
    for (const [i, exame] of this.exames.entries()) {
      if (!exame.arquivos.length) {
        continue;
      }
      try {
        for (const arquivo of exame.arquivos) {
          await firstValueFrom(this.exameService.anexar(ids[i], arquivo));
        }
        await firstValueFrom(this.exameService.informarResultado(ids[i], exame.resultado ?? '', `${this.dia}T${this.hora}`));
      } catch {
        faltou.push(exame.nome);
      }
    }
    this.enviandoArquivos = false;
    if (faltou.length) {
      this.toast.erro(`O atendimento foi registrado, mas o resultado não foi enviado: ${faltou.join(', ')}. Informe em Cuidados ao paciente, Exames.`);
    }
    this.fechada.emit();
  }

  private sinais(): Classificacao | null {
    if (this.classificacao && this.diretoAoMedico) {
      return { ...this.classificacao, risco: null, classificadoEm: null };
    }
    return this.classificacao && {
      ...this.classificacao, classificadoEm: `${this.diaClassificado}T${this.horaClassificado}`,
    };
  }

  private enviar<T>(pedido: Observable<T>, mensagem: string, depois: (resposta: T) => void): void {
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    pedido.subscribe({
      next: (resposta) => {
        this.toast.sucesso(mensagem);
        depois(resposta);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        // O campo da classificação volta como classificacao.temperatura
        this.campos = Object.fromEntries(Object.entries(camposComErro(e)).map(([campo, texto]) => [campo.replace('classificacao.', ''), texto]));
        this.salvando = false;
      },
    });
  }
}
