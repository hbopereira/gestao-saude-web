import { Component, DestroyRef, OnInit, TemplateRef, inject, input, output } from '@angular/core';
import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, interval } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { textoErro } from '../../../../../util/erros';
import { SITUACOES, RISCOS } from '../../../../constantes/hospital';
import { ItemFila, StatusAtendimento } from '../../../../model/atendimento';
import { textoAmbulancia } from '../../../../util/ambulancia';
import { horaOuDia, minutosDesde, textoMinutos } from '../../../../util/tempo';
import { ConfiguracaoHospitalService } from '../../../configuracao-hospital/configuracao-hospital.service';
import { AtendimentoService } from '../../atendimento.service';

const ATUALIZAR_A_CADA = 15_000;

// Lista de quem está no pronto-atendimento, com a cor e a espera. Usada pela recepção, enfermagem e médico;
// cada tela passa os próprios botões em [acoes]
@Component({
  selector: 'app-fila',
  imports: [NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './fila.component.html',
})
export class FilaComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private destroyRef = inject(DestroyRef);

  status = input.required<StatusAtendimento[]>();
  vazio = input('Ninguém no momento');
  acoes = input<TemplateRef<{ $implicit: ItemFila }>>();
  // A tela atualiza os totais junto com a lista
  atualizada = output<void>();

  itens: ItemFila[] = [];
  pagina = 0;
  tamanho = 10;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = true;
  erro = '';

  horaOuDia = horaOuDia;
  // A atualização automática não recria a linha: o botão em uso não perde o clique nem o foco
  porId = (_: number, item: { id: number }) => item.id;
  textoAmbulancia = textoAmbulancia;
  situacao = (status: string) => SITUACOES[status] ?? status;
  risco = (item: ItemFila) => RISCOS.find((r) => r.valor === item.risco);

  private prazos = new Map<string, number>();
  private busca?: Subscription;

  ngOnInit(): void {
    this.configuracaoService.prazos().subscribe({
      next: (prazos) => (this.prazos = new Map(prazos.map((p) => [p.risco, p.minutos]))),
      // Sem os prazos a lista funciona; só não marca o atraso
      error: () => {},
    });
    this.carregar();
    interval(ATUALIZAR_A_CADA).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.carregar());
    this.destroyRef.onDestroy(() => this.busca?.unsubscribe());
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.busca = this.atendimentoService.fila(this.status(), this.pagina, this.tamanho).subscribe({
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
        this.atualizada.emit();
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

  textoExames(item: ItemFila): string {
    return item.exames === 1 ? (item.examesProntos ? 'Exame pronto' : 'Esperando exame') : `${item.examesProntos} de ${item.exames} exames prontos`;
  }

  naEspera(item: ItemFila): boolean {
    return item.status === 'AGUARDANDO_CLASSIFICACAO' || item.status === 'AGUARDANDO_MEDICO';
  }

  espera(item: ItemFila): string {
    return textoMinutos(minutosDesde(item.chegadaEm));
  }

  prazo(item: ItemFila): number | undefined {
    return item.risco ? this.prazos.get(item.risco) : undefined;
  }

  textoPrazo(item: ItemFila): string {
    const prazo = this.prazo(item);
    return prazo === undefined ? '' : prazo === 0 ? 'imediato' : `prazo ${textoMinutos(prazo)}`;
  }

  atrasado(item: ItemFila): boolean {
    const prazo = this.prazo(item);
    return item.status === 'AGUARDANDO_MEDICO' && prazo !== undefined && minutosDesde(item.chegadaEm) > prazo;
  }
}
