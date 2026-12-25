import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { acompanharHora } from '../../../../../util/relogio';
import { formatarPlaca, hoje } from '../../../../../util/validacoes';
import { AvisoViagem } from '../../../../model/minhas-viagens';
import { AvisoViagemService } from './aviso-viagem.service';

// Aviso no alto da agenda: o motorista registrou pelo celular que chegou ao destino ou que voltou
@Component({
  selector: 'app-avisos-motorista',
  imports: [DatePipe, NgFor, NgIf, PaginacaoComponent],
  templateUrl: './avisos-motorista.component.html',
})
export class AvisosMotoristaComponent implements OnInit, OnDestroy {
  private service = inject(AvisoViagemService);
  private toast = inject(ToastService);

  avisos: AvisoViagem[] = [];
  pagina = 0;
  tamanho = 5;
  totalPaginas = 0;
  totalRegistros = 0;
  erro = '';
  salvando = new Set<number>();
  formatarPlaca = formatarPlaca;
  private consulta?: Subscription;

  constructor() {
    acompanharHora(() => this.carregar());
  }

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    this.consulta?.unsubscribe();
  }

  carregar(): void {
    this.consulta?.unsubscribe();
    this.consulta = this.service.listar(this.pagina, this.tamanho).subscribe({
      next: (r) => {
        this.avisos = r.content;
        this.totalPaginas = r.page.totalPages;
        this.totalRegistros = r.page.totalElements;
        this.erro = '';
        if (!this.avisos.length && this.pagina > 0) {
          this.irParaPagina(Math.max(0, this.totalPaginas - 1));
        }
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  ciente(aviso: AvisoViagem): void {
    this.salvando.add(aviso.id);
    this.service.ciente(aviso.id).subscribe({
      next: () => {
        this.salvando.delete(aviso.id);
        this.avisos = this.avisos.filter((a) => a.id !== aviso.id);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.delete(aviso.id);
        this.toast.erro(textoErro(e));
      },
    });
  }

  // De outro dia mostra também a data
  formato(quando: string): string {
    return quando.startsWith(hoje()) ? "'às' HH:mm" : "dd/MM 'às' HH:mm";
  }

  identificar(_: number, aviso: AvisoViagem): number {
    return aviso.id;
  }
}
