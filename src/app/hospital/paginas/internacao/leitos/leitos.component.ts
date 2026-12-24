import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription, interval } from 'rxjs';

import { ADMIN, ENFERMAGEM } from '../../../../constantes/perfis';
import { AuthService } from '../../../../seguranca/auth.service';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { hoje } from '../../../../util/validacoes';
import { ItemEspera, ItemLeito } from '../../../model/internacao';
import { diaInternacao } from '../../../util/internacao';
import { ListaPaginada } from '../../../util/lista-paginada';
import { horaOuDia, idade } from '../../../util/tempo';
import { EscolherLeitoComponent } from '../components/escolher-leito/escolher-leito.component';
import { InternacaoService } from '../internacao.service';

const ATUALIZAR_A_CADA = 15_000;

// Quem está em cada leito e quem espera por um
@Component({
  selector: 'app-leitos',
  imports: [DatePipe, EscolherLeitoComponent, NgFor, NgIf, PaginacaoComponent, RouterLink],
  templateUrl: './leitos.component.html',
})
export class LeitosComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  // O médico pede a internação; quem escolhe e libera o leito é a enfermagem
  cuidaDosLeitos = inject(AuthService).temPerfil([ADMIN, ENFERMAGEM]);

  setores: { nome: string; leitos: ItemLeito[] }[] = [];
  ocupados = 0;
  livres = 0;
  limpeza = 0;
  carregando = true;
  erro = '';
  liberando = false;
  escolhendo: ItemEspera | null = null;

  espera = new ListaPaginada<ItemEspera>((p, t) => this.internacaoService.aguardandoLeito(p, t), 5);

  hoje = hoje;
  idade = idade;
  horaOuDia = horaOuDia;
  diaInternacao = diaInternacao;
  // A atualização automática não recria o cartão: o botão em uso não perde o clique
  porId = (_: number, item: { id: number }) => item.id;
  porNome = (_: number, item: { nome: string }) => item.nome;

  private busca?: Subscription;

  ngOnInit(): void {
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => {
      this.busca?.unsubscribe();
      this.espera.parar();
    });
  }

  carregar(): void {
    this.espera.carregar();
    this.busca?.unsubscribe();
    this.busca = this.internacaoService.mapa().subscribe({
      next: (leitos) => {
        this.setores = [...new Set(leitos.map((l) => l.setor))].map((nome) => ({ nome, leitos: leitos.filter((l) => l.setor === nome) }));
        this.ocupados = leitos.filter((l) => l.internacaoId).length;
        this.limpeza = leitos.filter((l) => l.limpeza).length;
        this.livres = leitos.length - this.ocupados - this.limpeza;
        this.carregando = false;
        this.erro = '';
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  escolhido(leito: string): void {
    this.toast.sucesso(`${this.escolhendo!.pacienteNome} internado no ${leito}.`);
    this.escolhendo = null;
    this.carregar();
  }

  liberar(leito: ItemLeito): void {
    this.liberando = true;
    this.toast.limpar();
    this.internacaoService.liberarLeito(leito.id).subscribe({
      next: () => {
        this.toast.sucesso(`${leito.nome} pronto para receber.`);
        this.liberando = false;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.liberando = false;
        this.carregar();
      },
    });
  }
}
