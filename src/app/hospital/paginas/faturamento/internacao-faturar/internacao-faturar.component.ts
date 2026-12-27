import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { ErroCampoDirective } from '../../../../templates/erro-campo/erro-campo.directive';
import { nomeDoMes, somarMeses } from '../../../../templates/escolha-mes/escolha-mes.component';
import { MascaraDirective } from '../../../../templates/mascara/mascara.directive';
import { avisarAoSair } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../util/erros';
import { hoje } from '../../../../util/validacoes';
import { carateres, motivosSaida, situacoesAih } from '../../../constantes/faturamento';
import { FichaAih, Laudo, ProcedimentoResumo, TipoPendencia } from '../../../model/faturamento';
import { enviarAte, formatarProcedimento } from '../../../util/faturamento';
import { idade } from '../../../util/tempo';
import { CorrigirDadosComponent } from '../components/corrigir-dados/corrigir-dados.component';
import { LaudoImpressoComponent } from '../components/laudo-impresso/laudo-impresso.component';
import { FaturamentoService } from '../faturamento.service';

// Laudo, autorização e fechamento de uma internação. Pode ser salvo pela metade
@Component({
  selector: 'app-internacao-faturar',
  imports: [BuscaSelectComponent, CorrigirDadosComponent, DatePipe, ErroCampoDirective, FormsModule, LaudoImpressoComponent, MascaraDirective, NgFor,
    NgIf, RouterLink],
  templateUrl: './internacao-faturar.component.html',
})
export class InternacaoFaturarComponent implements OnInit {
  private faturamentoService = inject(FaturamentoService);
  private toast = inject(ToastService);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  ficha: FichaAih | null = null;
  laudo!: Laudo;
  // Sem marcar, o procedimento realizado é o mesmo que foi pedido
  outroProcedimento = false;
  corrigindo: { tipo: TipoPendencia; id: number; nome: string } | null = null;
  imprimindo = false;
  mesEnvio = '';
  mesesEnvio: string[] = [];

  carregando = true;
  salvando = false;
  erro = '';
  campos: CamposComErro = {};

  carateres = carateres();
  motivos = motivosSaida();
  situacoes = situacoesAih();
  idade = idade;
  nomeDoMes = nomeDoMes;
  buscarProcedimentos = (texto: string, pagina: number) => this.faturamentoService.escolherProcedimento(true, texto, pagina);
  rotuloProcedimento = (p: ProcedimentoResumo) => `${formatarProcedimento(p.codigo)} ${p.nome}`;

  // Como o laudo estava ao abrir ou salvar
  private original = '';

  constructor() {
    avisarAoSair(() => !!this.ficha && this.digitado() !== this.original);
  }

  ngOnInit(): void {
    this.faturamentoService.abrir(this.id).subscribe({
      next: (f) => this.mostrar(f),
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  dias(f: FichaAih): number {
    const dia = (d: string) => Date.parse(d.substring(0, 10));
    return Math.round((dia(f.encerradaEm!) - dia(f.internadaEm)) / 86_400_000);
  }

  prazo(f: FichaAih): string {
    return nomeDoMes(enviarAte(f.encerradaEm!));
  }

  // O que ainda impede o envio, em palavras
  faltando(f: FichaAih): string[] {
    const falta = (condicao: unknown, texto: string) => (condicao ? [] : [texto]);
    return [
      ...falta(f.cid, 'CID'), ...falta(f.carater, 'caráter da internação'), ...falta(f.procedimentoPedido, 'procedimento pedido'),
      ...falta(f.procedimentoRealizado, 'procedimento realizado'), ...falta(f.numero, 'número da AIH'), ...falta(f.autorizador, 'quem autorizou'),
      ...(f.encerradaEm ? falta(f.motivoSaida, 'motivo da saída') : []),
    ];
  }

  numeroInvalido(): boolean {
    return !!this.laudo.numero && this.laudo.numero.length !== 13;
  }

  salvar(depois?: () => void): void {
    if (this.salvando || this.numeroInvalido()) {
      return;
    }
    const l = this.laudo;
    const texto = (t: string | null) => t?.trim() || null;
    const laudo: Laudo = {
      ...l, sintomas: texto(l.sintomas), justificativa: texto(l.justificativa), exames: texto(l.exames), cid: texto(l.cid), numero: texto(l.numero),
      autorizador: texto(l.autorizador), procedimentoRealizadoId: this.outroProcedimento ? l.procedimentoRealizadoId : l.procedimentoPedidoId,
    };
    this.iniciar();
    this.faturamentoService.salvar(this.id, laudo).subscribe({
      next: (f) => {
        this.mostrar(f);
        this.toast.sucesso('Internação salva.');
        depois?.();
      },
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  imprimir(): void {
    if (this.ficha!.situacao === 'ENVIADA') {
      this.imprimindo = true;
    } else {
      this.salvar(() => (this.imprimindo = true));
    }
  }

  marcarEnviada(): void {
    this.executar(this.faturamentoService.marcarEnviada(this.id, this.mesEnvio), 'Marcada como enviada.');
  }

  desfazerEnvio(): void {
    this.executar(this.faturamentoService.desfazerEnvio(this.id), 'Envio desfeito.');
  }

  // Atualiza os avisos sem perder o que foi digitado e ainda não foi salvo
  corrigido(): void {
    this.corrigindo = null;
    this.faturamentoService.abrir(this.id).subscribe({
      next: (f) => (this.ficha = f),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  private executar(requisicao: Observable<void>, mensagem: string): void {
    if (this.salvando) {
      return;
    }
    this.iniciar();
    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.ngOnInit();
      },
      error: (e: HttpErrorResponse) => this.falhou(e),
    });
  }

  private iniciar(): void {
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
  }

  private falhou(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
    this.campos = camposComErro(e);
    this.salvando = false;
  }

  private digitado(): string {
    return JSON.stringify([this.laudo, this.outroProcedimento]);
  }

  private mostrar(f: FichaAih): void {
    this.ficha = f;
    this.laudo = {
      sintomas: f.sintomas, justificativa: f.justificativa, exames: f.exames, cid: f.cid, carater: f.carater,
      procedimentoPedidoId: f.procedimentoPedido?.id ?? null, procedimentoRealizadoId: f.procedimentoRealizado?.id ?? null, numero: f.numero,
      autorizador: f.autorizador, motivoSaida: f.motivoSaida,
    };
    this.outroProcedimento = !!f.procedimentoRealizado && f.procedimentoRealizado.id !== f.procedimentoPedido?.id;
    this.original = this.digitado();
    this.mesesEnvio = f.encerradaEm ? [0, 1, 2, 3].map((n) => somarMeses(f.encerradaEm!.substring(0, 7), n)).filter((m) => m <= hoje().substring(0, 7)) : [];
    this.mesEnvio = this.mesesEnvio.at(-1) ?? '';
    this.carregando = false;
    this.salvando = false;
  }
}
