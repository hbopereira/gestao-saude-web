import { Component, OnInit, inject, input, output } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../../../../seguranca/auth.service';
import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { DOCUMENTOS } from '../../constantes/documento';
import { ItemDocumento, TipoDocumento } from '../../model/documento';
import { ListaPaginada } from '../../../../../util/lista-paginada';
import { horaOuDia } from '../../../../util/tempo';
import { DocumentoService } from '../../documento.service';
import { EmitirAtestadoComponent } from '../emitir-atestado/emitir-atestado.component';
import { EmitirComparecimentoComponent } from '../emitir-comparecimento/emitir-comparecimento.component';
import { EmitirEncaminhamentoComponent } from '../emitir-encaminhamento/emitir-encaminhamento.component';

// Atestado, comparecimento e encaminhamento de um atendimento. Quem usa mostra a folha de (imprimir)
@Component({
  selector: 'app-documentos-atendimento',
  imports: [EmitirAtestadoComponent, EmitirComparecimentoComponent, EmitirEncaminhamentoComponent, EstornoComponent, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './documentos-atendimento.component.html',
})
export class DocumentosAtendimentoComponent implements OnInit {
  private documentoService = inject(DocumentoService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  atendimentoId = input.required<number>();
  paciente = input.required<string>();
  chegadaEm = input.required<string>();
  // Nulo enquanto o paciente está no hospital
  saidaEm = input<string | null>(null);
  cid = input<string | null>(null);
  // Nos atendimentos anteriores: só imprime de novo
  soLeitura = input(false);
  imprimir = output<number>();

  documentos = new ListaPaginada<ItemDocumento>((p, t) => this.documentoService.listar(this.atendimentoId(), p, t), 5);
  tipos: TipoDocumento[] = ['ATESTADO', 'COMPARECIMENTO', 'ENCAMINHAMENTO'];
  nomes = (tipo: TipoDocumento) => DOCUMENTOS[tipo];
  emitindo: TipoDocumento | null = null;
  anulando: ItemDocumento | null = null;
  salvando = false;
  erro = '';
  horaOuDia = horaOuDia;

  ngOnInit(): void {
    this.documentos.carregar();
  }

  emitido(id: number): void {
    this.emitindo = null;
    this.documentos.carregar();
    this.imprimir.emit(id);
  }

  detalhe(d: ItemDocumento): string {
    return d.dias ? `, ${d.dias} ${d.dias === 1 ? 'dia' : 'dias'}` : d.especialidade ? `, ${d.especialidade}` : '';
  }

  // O que alguém assinou, só essa pessoa anula
  podeAnular(d: ItemDocumento): boolean {
    return !this.soLeitura() && !d.anuladoEm && (d.tipo === 'COMPARECIMENTO' || d.emissorId === this.auth.usuario?.id);
  }

  abrirAnulacao(d: ItemDocumento): void {
    this.erro = '';
    this.anulando = d;
  }

  anular(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.documentoService.anular(this.anulando!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`${this.nomes(this.anulando!.tipo).titulo}: documento anulado. Recolha o papel com o paciente.`);
        this.salvando = false;
        this.anulando = null;
        this.documentos.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
