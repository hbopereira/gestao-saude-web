import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgIf } from '@angular/common';

import { racas } from '../../../../../constantes/dados-sus';
import { formatarCns, formatarCpf, formatarTelefone } from '../../../../../util/validacoes';
import { carateres } from '../../../../constantes/faturamento';
import { FichaAih, ProcedimentoResumo } from '../../../../model/faturamento';
import { formatarProcedimento } from '../../../../util/faturamento';

// Laudo no papel, para o médico assinar e o autorizador preencher
@Component({
  selector: 'app-laudo-impresso',
  imports: [DatePipe, NgIf],
  templateUrl: './laudo-impresso.component.html',
})
export class LaudoImpressoComponent implements OnInit {
  private injector = inject(Injector);

  ficha = input.required<FichaAih>();
  fechado = output<void>();

  formatarCns = formatarCns;
  formatarCpf = formatarCpf;
  formatarTelefone = formatarTelefone;

  ngOnInit(): void {
    window.scrollTo({ top: 0 });
    afterNextRender(() => this.imprimir(), { injector: this.injector });
  }

  sexo(): string {
    const sexo = this.ficha().paciente.sexo;
    return sexo === 'FEMININO' ? 'Feminino' : sexo === 'MASCULINO' ? 'Masculino' : '';
  }

  raca(): string {
    const { racaCor, etnia } = this.ficha().paciente;
    return (racas().find((r) => r.valor === racaCor)?.descricao ?? '') + (etnia ? `, ${etnia}` : '');
  }

  carater(): string {
    return carateres().find((c) => c.valor === this.ficha().carater)?.descricao ?? '';
  }

  procedimento(p: ProcedimentoResumo | null): string {
    return p ? `${formatarProcedimento(p.codigo)} ${p.nome}` : '';
  }

  imprimir(): void {
    window.print();
  }
}
