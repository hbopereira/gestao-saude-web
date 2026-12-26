import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

import { ADMIN, ENFERMAGEM, MEDICO } from '../../../constantes/perfis';
import { AuthService } from '../../../seguranca/auth.service';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { ontem } from '../../../util/validacoes';
import { InternadoVisita, RegrasVisita, Visita } from '../../model/visita';
import { ListaPaginada } from '../../util/lista-paginada';
import { horaOuDia, idade } from '../../util/tempo';
import { direitoAcompanhante } from '../../util/visita';
import { AvisoVisitasComponent } from './components/aviso-visitas/aviso-visitas.component';
import { RegistrarEntradaComponent } from './components/registrar-entrada/registrar-entrada.component';
import { VisitaService } from './visita.service';

const ATUALIZAR_A_CADA = 30_000;

type Aba = 'internados' | 'presentes' | 'sairam';

// A recepção registra quem entra para ficar com um internado e quem sai
@Component({
  selector: 'app-visita',
  imports: [AvisoVisitasComponent, NgFor, NgIf, PaginacaoComponent, RegistrarEntradaComponent, TabelaCartoesDirective],
  templateUrl: './visita.component.html',
})
export class VisitaComponent implements OnInit {
  private visitaService = inject(VisitaService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  abas: { valor: Aba; descricao: string }[] = [
    { valor: 'internados', descricao: 'Internados' },
    { valor: 'presentes', descricao: 'No hospital agora' },
    { valor: 'sairam', descricao: 'Saíram desde ontem' },
  ];
  aba: Aba = 'internados';

  internados = new ListaPaginada<InternadoVisita>((p, t) => this.visitaService.internados(p, t), 10);
  presentes = new ListaPaginada<Visita>((p, t) => this.visitaService.presentes(p, t), 10);
  sairam = new ListaPaginada<Visita>((p, t) => this.visitaService.sairam(ontem(), p, t), 10);
  regras: RegrasVisita | null = null;

  recebendo: InternadoVisita | null = null;
  avisando: InternadoVisita | null = null;
  salvando = false;

  // Quem escreve o recado para a recepção
  cuidaDoPaciente = inject(AuthService).temPerfil([ADMIN, ENFERMAGEM, MEDICO]);

  idade = idade;
  horaOuDia = horaOuDia;
  direitoAcompanhante = direitoAcompanhante;
  porId = (_: number, item: { id: number }) => item.id;

  get visitas(): ListaPaginada<Visita> {
    return this.aba === 'presentes' ? this.presentes : this.sairam;
  }

  ngOnInit(): void {
    this.visitaService.regras().subscribe({
      next: (regras) => (this.regras = regras),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => [this.internados, this.presentes, this.sairam].forEach((lista) => lista.parar()));
  }

  // Quem está no hospital é sempre buscado, para o total da aba
  carregar(): void {
    this.presentes.carregar();
    if (this.aba === 'internados') {
      this.internados.carregar();
    } else if (this.aba === 'sairam') {
      this.sairam.carregar();
    }
  }

  mudarAba(aba: Aba): void {
    this.aba = aba;
    this.carregar();
  }

  quemEsta(i: InternadoVisita): string {
    const partes = [
      i.acompanhantes ? `${i.acompanhantes} ${i.acompanhantes === 1 ? 'acompanhante' : 'acompanhantes'}` : '',
      i.visitantes ? `${i.visitantes} ${i.visitantes === 1 ? 'visita' : 'visitas'}` : '',
    ];
    return partes.filter(Boolean).join(', ') || 'Ninguém';
  }

  entrou(nome: string): void {
    this.toast.sucesso(`Entrada de ${nome} registrada.`);
    this.recebendo = null;
    this.carregar();
  }

  avisoSalvo(): void {
    this.toast.sucesso('Aviso atualizado. A recepção já vê.');
    this.avisando = null;
    this.carregar();
  }

  sair(visita: Visita): void {
    this.salvando = true;
    this.toast.limpar();
    this.visitaService.sair(visita.id).subscribe({
      next: () => {
        this.toast.sucesso(`Saída de ${visita.nome} registrada.`);
        this.salvando = false;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
        this.carregar();
      },
    });
  }
}
