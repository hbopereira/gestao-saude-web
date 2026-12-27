import { Component, DestroyRef, OnChanges, OnInit, SimpleChanges, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, interval } from 'rxjs';

import { ADMIN, MEDICO } from '../../../../../constantes/perfis';
import { AuthService } from '../../../../../seguranca/auth.service';
import { EstornoComponent } from '../../../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { hoje } from '../../../../../util/validacoes';
import { STATUS_EXAME } from '../../../../constantes/exame';
import { Exame, StatusExame } from '../../../../model/exame';
import { horaOuDia } from '../../../../util/tempo';
import { ExameService, FiltroExame } from '../../exame.service';
import { ArquivosExameComponent } from '../arquivos-exame/arquivos-exame.component';
import { InformarResultadoComponent } from '../informar-resultado/informar-resultado.component';

const ATUALIZAR_A_CADA = 30_000;

// Exames do hospital inteiro ou de um atendimento, com os botões que cada perfil pode usar
@Component({
  selector: 'app-lista-exames',
  imports: [ArquivosExameComponent, DatePipe, EstornoComponent, InformarResultadoComponent, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './lista-exames.component.html',
})
export class ListaExamesComponent implements OnChanges, OnInit {
  private exameService = inject(ExameService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  filtro = input.required<FiltroExame>();
  vazio = input('Nenhum exame');
  // Dentro da ficha o paciente já está escrito na tela
  comPaciente = input(true);
  // itens: só os desta página, com os que faltam na frente
  atualizada = output<{ total: number; itens: Exame[] }>();
  // Alguém usou um botão. Esta lista já se atualiza sozinha
  mudou = output<void>();

  itens: Exame[] = [];
  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  informando: Exame | null = null;
  comArquivos: Exame | null = null;
  encerrando: Exame | null = null;
  salvando = false;
  erroMotivo = '';

  podeCancelar = this.auth.temPerfil([ADMIN, MEDICO]);
  horaOuDia = horaOuDia;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porId = (_: number, item: { id: number }) => item.id;
  status = (valor: StatusExame) => STATUS_EXAME[valor];

  private busca?: Subscription;

  ngOnInit(): void {
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => this.busca?.unsubscribe());
  }

  // Mudou a busca: começa da primeira página
  ngOnChanges(mudancas: SimpleChanges): void {
    if (mudancas['filtro'] && !mudancas['filtro'].firstChange) {
      this.irParaPagina(0);
    }
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.exameService.listar(this.pagina, this.tamanho, this.filtro()).subscribe({
      next: (resposta) => {
        this.itens = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
        this.erro = '';
        // A última página esvaziou enquanto a pessoa estava nela
        if (this.itens.length === 0 && this.pagina > 0) {
          this.irParaPagina(Math.max(0, this.totalPaginas - 1));
          return;
        }
        this.atualizada.emit({ total: this.totalRegistros, itens: this.itens });
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  pendente(exame: Exame): boolean {
    return exame.status === 'PEDIDO' || exame.status === 'FEITO';
  }

  // Ainda pode ser feito: o prazo só tira da lista
  vencido(exame: Exame): boolean {
    return exame.status === 'PEDIDO' && !!exame.fazerAte && exame.fazerAte < hoje();
  }

  // Só quem digitou anula o resultado
  podeAnular(exame: Exame): boolean {
    return exame.status === 'PRONTO' && exame.resultadoPorId === this.auth.usuario?.id;
  }

  marcarFeito(exame: Exame): void {
    this.toast.limpar();
    this.salvando = true;
    this.exameService.marcarFeito(exame.id).subscribe({
      next: () => this.concluido(`${exame.nome} feito. Falta o resultado.`),
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
        this.carregar();
      },
    });
  }

  resultadoSalvo(): void {
    const nome = this.informando!.nome;
    this.informando = null;
    this.concluido(`Resultado de ${nome} salvo.`);
  }

  abrirEncerrar(exame: Exame): void {
    this.erroMotivo = '';
    this.encerrando = exame;
  }

  encerrar(motivo: string): void {
    const exame = this.encerrando!;
    const anular = exame.status === 'PRONTO';
    const acao: Observable<void> = anular ? this.exameService.anularResultado(exame.id, motivo) : this.exameService.cancelar(exame.id, motivo);
    this.salvando = true;
    this.erroMotivo = '';
    acao.subscribe({
      next: () => {
        this.encerrando = null;
        this.concluido(anular ? `Resultado anulado. ${exame.nome} voltou para a lista.` : `${exame.nome} cancelado.`);
      },
      error: (e: HttpErrorResponse) => {
        this.erroMotivo = textoErro(e);
        this.salvando = false;
      },
    });
  }

  private concluido(mensagem: string): void {
    this.toast.sucesso(mensagem);
    this.salvando = false;
    this.carregar();
    this.mudou.emit();
  }
}
