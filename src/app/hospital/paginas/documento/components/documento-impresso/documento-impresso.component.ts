import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { formatarCpf } from '../../../../../util/validacoes';
import { DOCUMENTOS } from '../../../../constantes/documento';
import { DocumentoImpresso, TipoDocumento } from '../../../../model/documento';
import { DocumentoService } from '../../documento.service';

// O papel do paciente, para assinar. Abre a impressão assim que aparece
@Component({
  selector: 'app-documento-impresso',
  imports: [DatePipe, NgIf],
  templateUrl: './documento-impresso.component.html',
})
export class DocumentoImpressoComponent implements OnInit {
  private documentoService = inject(DocumentoService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  documentoId = input.required<number>();
  // A recepção só pode abrir a declaração de comparecimento
  soComparecimento = input(false);
  fechada = output<void>();

  dados: DocumentoImpresso | null = null;
  nomes = (tipo: TipoDocumento) => DOCUMENTOS[tipo];
  formatarCpf = formatarCpf;

  ngOnInit(): void {
    this.documentoService.imprimir(this.documentoId(), this.soComparecimento()).subscribe({
      next: (dados) => {
        this.dados = dados;
        window.scrollTo({ top: 0 });
        afterNextRender(() => this.imprimir(), { injector: this.injector });
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.fechada.emit();
      },
    });
  }

  imprimir(): void {
    window.print();
  }
}
