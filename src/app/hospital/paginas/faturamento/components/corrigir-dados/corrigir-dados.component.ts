import { Component, ElementRef, HostListener, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { DadosSus } from '../../../../../model/paciente';
import { DadosSusComponent } from '../../../../../paginas/paciente/components/dados-sus/dados-sus.component';
import { ErroCampoDirective } from '../../../../../templates/erro-campo/erro-campo.directive';
import { MascaraDirective } from '../../../../../templates/mascara/mascara.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { CamposComErro, camposComErro, textoErro } from '../../../../../util/erros';
import { cnsValido, formatarCns, preenchido } from '../../../../../util/validacoes';
import { TipoPendencia } from '../../../../model/faturamento';
import { FaturamentoService } from '../../faturamento.service';

// Janela que completa só o que o SUS pede, sem abrir o cadastro inteiro
@Component({
  selector: 'app-corrigir-dados',
  imports: [DadosSusComponent, ErroCampoDirective, FormsModule, MascaraDirective, NgIf],
  templateUrl: './corrigir-dados.component.html',
})
export class CorrigirDadosComponent implements OnInit {
  private faturamentoService = inject(FaturamentoService);
  private toast = inject(ToastService);
  private injector = inject(Injector);

  tipo = input.required<TipoPendencia>();
  // Do paciente, do profissional ou, sem CID, do atendimento
  id = input.required<number>();
  nome = input.required<string>();
  diagnostico = input<string | null>(null);
  salvo = output<void>();
  fechada = output<void>();

  paciente: DadosSus = { sexo: null, racaCor: null, etnia: null, nacionalidade: null, municipioId: null };
  cns = '';
  cbo = '';
  cid = '';
  carregando = false;
  salvando = false;
  erro = '';
  campos: CamposComErro = {};

  private janela = viewChild.required<ElementRef<HTMLElement>>('janela');

  ngOnInit(): void {
    afterNextRender(() => this.janela().nativeElement.focus(), { injector: this.injector });
    const falhou = (e: HttpErrorResponse) => {
      this.erro = textoErro(e);
      this.carregando = false;
    };
    if (this.tipo() === 'PACIENTE') {
      this.carregando = true;
      this.faturamentoService.paciente(this.id()).subscribe({
        next: (p) => {
          this.paciente = { ...p, nacionalidade: p.nacionalidade ?? 'BRASILEIRA' };
          this.carregando = false;
        },
        error: falhou,
      });
    } else if (this.tipo() === 'PROFISSIONAL') {
      this.carregando = true;
      this.faturamentoService.profissional(this.id()).subscribe({
        next: (p) => {
          this.cns = formatarCns(p.cns);
          this.cbo = p.cbo ?? '';
          this.carregando = false;
        },
        error: falhou,
      });
    }
  }

  cnsComErro(): boolean {
    return preenchido(this.cns) && !cnsValido(this.cns);
  }

  valido(): boolean {
    const p = this.paciente;
    switch (this.tipo()) {
      case 'PACIENTE':
        return !!p.sexo && !!p.racaCor && !!p.nacionalidade && !!p.municipioId && (p.racaCor !== 'INDIGENA' || preenchido(p.etnia));
      case 'PROFISSIONAL':
        return cnsValido(this.cns) && this.cbo.replace(/\D/g, '').length === 6;
      default:
        return /^[A-Z]\d{2}\.?[0-9A-Z]?$/i.test(this.cid.trim());
    }
  }

  salvar(): void {
    if (!this.valido() || this.salvando || this.carregando) {
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.campos = {};
    this.requisicao().subscribe({
      next: () => {
        this.toast.sucesso(`${this.nome()}: dados salvos.`);
        this.salvo.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }

  private requisicao(): Observable<void> {
    switch (this.tipo()) {
      case 'PACIENTE':
        return this.faturamentoService.completarPaciente(this.id(), this.paciente);
      case 'PROFISSIONAL':
        return this.faturamentoService.completarProfissional(this.id(), { cns: this.cns, cbo: this.cbo });
      default:
        return this.faturamentoService.informarCid(this.id(), this.cid.trim());
    }
  }
}
