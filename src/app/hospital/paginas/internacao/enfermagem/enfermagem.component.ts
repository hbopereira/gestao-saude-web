import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';

import { EstornoComponent } from '../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { descricaoVia } from '../../../constantes/medicacao';
import { Prescricao, Tarefa } from '../../../model/internacao';
import { ParaAplicar } from '../../../model/medicacao';
import { podeAplicar, prazoTarefa, textoPrescricao } from '../../../util/internacao';
import { ListaPaginada } from '../../../util/lista-paginada';
import { horaOuDia } from '../../../util/tempo';
import { AplicarMedicacaoComponent } from '../../medicacao/components/aplicar-medicacao/aplicar-medicacao.component';
import { MedicacaoService } from '../../medicacao/medicacao.service';
import { MedirSinaisComponent } from '../components/medir-sinais/medir-sinais.component';
import { InternacaoService } from '../internacao.service';

const ATUALIZAR_A_CADA = 15_000;

// Tudo o que os internados precisam nas próximas 12 horas, por horário
@Component({
  selector: 'app-enfermagem',
  imports: [AplicarMedicacaoComponent, EstornoComponent, MedirSinaisComponent, NgFor, NgIf, PaginacaoComponent, RouterLink, TabelaCartoesDirective],
  templateUrl: './enfermagem.component.html',
})
export class EnfermagemComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private medicacaoService = inject(MedicacaoService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  tarefas = new ListaPaginada<Tarefa>((p, t) => this.internacaoService.tarefas(p, t), 15);
  sePrecisar = new ListaPaginada<Prescricao>((p, t) => this.internacaoService.seNecessario(p, t), 10);

  aplicando: ParaAplicar | null = null;
  medindo: Tarefa | null = null;
  recusando: Tarefa | null = null;
  salvando = false;
  erro = '';

  horaOuDia = horaOuDia;
  prazo = prazoTarefa;
  podeAplicar = podeAplicar;
  descricaoVia = descricaoVia;
  textoPrescricao = textoPrescricao;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porTarefa = (_: number, t: Tarefa) => t.tipo + t.id;
  porId = (_: number, item: { id: number }) => item.id;

  ngOnInit(): void {
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => {
      this.tarefas.parar();
      this.sePrecisar.parar();
    });
  }

  carregar(): void {
    this.tarefas.carregar();
    this.sePrecisar.carregar();
  }

  aplicar(t: Tarefa): void {
    this.aplicando = {
      id: t.id, senha: t.leito ?? 'Sem leito', pacienteNome: t.paciente, alergias: t.alergias, medicamento: t.medicamento!, dose: t.dose!, via: t.via!,
    };
  }

  aplicarSePrecisar(p: Prescricao): void {
    this.aplicando = {
      id: p.id, senha: p.leito ?? 'Sem leito', pacienteNome: p.pacienteNome, alergias: p.alergias, medicamento: p.medicamento,
      dose: `${p.dose}, ${p.condicao}`, via: p.via, sePrecisar: true,
    };
  }

  aplicada(): void {
    this.toast.sucesso(`${this.aplicando!.medicamento} aplicado em ${this.aplicando!.pacienteNome}.`);
    this.aplicando = null;
    this.carregar();
  }

  medido(): void {
    this.medindo = null;
    this.carregar();
  }

  abrirRecusa(tarefa: Tarefa): void {
    this.erro = '';
    this.recusando = tarefa;
  }

  naoAplicar(motivo: string): void {
    this.salvando = true;
    this.erro = '';
    this.medicacaoService.naoAplicar(this.recusando!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso('Registrado como não aplicado. O estoque não mudou.');
        this.salvando = false;
        this.recusando = null;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }
}
