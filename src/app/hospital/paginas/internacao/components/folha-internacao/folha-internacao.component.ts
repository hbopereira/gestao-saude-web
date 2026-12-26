import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { formatarCns, hoje } from '../../../../../util/validacoes';
import { descricaoVia } from '../../../../constantes/medicacao';
import { CabecalhoFolha, FolhaEvolucao, FolhaPrescricao, FolhaResumo, MedicamentoFolha, TipoFolha } from '../../../../model/impresso';
import { InternacaoService } from '../../internacao.service';

const TITULOS: Record<TipoFolha, string> = { prescricao: 'Prescrição do dia', evolucao: 'Evolução do paciente', resumo: 'Resumo de alta' };
const QUEM = { MEDICO: 'Médico', ENFERMAGEM: 'Enfermagem', EXAME: 'Exame' };
const SAIDAS: Record<string, string> = { ALTA: 'Alta', TRANSFERENCIA: 'Transferência', EVASAO: 'Saiu sem alta', OBITO: 'Óbito' };

// As folhas da pasta do internado, com brasão e lugar para assinar
@Component({
  selector: 'app-folha-internacao',
  imports: [DatePipe, DecimalPipe, FormsModule, NgFor, NgIf],
  templateUrl: './folha-internacao.component.html',
})
export class FolhaInternacaoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  internacaoId = input.required<number>();
  tipo = input.required<TipoFolha>();
  fechada = output<void>();

  prescricao: FolhaPrescricao | null = null;
  evolucao: FolhaEvolucao | null = null;
  resumo: FolhaResumo | null = null;
  cabecalho: CabecalhoFolha | null = null;
  carregando = false;

  // Só da evolução
  inicio = hoje();
  fim = hoje();
  hoje = hoje();

  titulos = TITULOS;
  quem = QUEM;
  saidas = SAIDAS;
  descricaoVia = descricaoVia;
  formatarCns = formatarCns;

  ngOnInit(): void {
    window.scrollTo({ top: 0 });
    // A evolução espera a pessoa conferir o período
    this.carregar(this.tipo() !== 'evolucao');
  }

  periodoValido(): boolean {
    return !!this.inicio && !!this.fim && this.inicio <= this.fim;
  }

  carregar(imprimir = false): void {
    const id = this.internacaoId();
    switch (this.tipo()) {
      case 'prescricao': return this.buscar(this.internacaoService.folhaPrescricao(id), (f) => (this.prescricao = f), imprimir);
      case 'evolucao': return this.buscar(this.internacaoService.folhaEvolucao(id, this.inicio, this.fim), (f) => (this.evolucao = f), imprimir);
      case 'resumo': return this.buscar(this.internacaoService.folhaResumo(id), (f) => (this.resumo = f), imprimir);
    }
  }

  intervalo(m: MedicamentoFolha): string {
    const horas = m.cadaHoras === 1 ? 'de hora em hora' : `de ${m.cadaHoras} em ${m.cadaHoras} horas`;
    return m.seNecessario ? `se precisar: ${m.condicao}, no máximo ${horas}` : m.cadaHoras ? horas : 'dose única';
  }

  imprimir(): void {
    window.print();
  }

  private buscar<T extends { cabecalho: CabecalhoFolha }>(folha: Observable<T>, guardar: (folha: T) => void, imprimir: boolean): void {
    this.carregando = true;
    this.toast.limpar();
    folha.subscribe({
      next: (dados) => {
        guardar(dados);
        this.cabecalho = dados.cabecalho;
        this.carregando = false;
        if (imprimir) {
          afterNextRender(() => this.imprimir(), { injector: this.injector });
        }
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
        // Na evolução dá para corrigir o período
        if (this.tipo() !== 'evolucao') {
          this.fechada.emit();
        }
      },
    });
  }
}
