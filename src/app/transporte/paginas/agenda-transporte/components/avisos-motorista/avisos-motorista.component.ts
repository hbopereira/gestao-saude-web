import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';

import { PaginacaoComponent } from '../../../../../templates/paginacao/paginacao.component';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { textoErro } from '../../../../../util/erros';
import { ListaPaginada } from '../../../../../util/lista-paginada';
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
export class AvisosMotoristaComponent implements OnInit {
  private service = inject(AvisoViagemService);
  private toast = inject(ToastService);

  avisos = new ListaPaginada<AvisoViagem>((pagina, tamanho) => this.service.listar(pagina, tamanho), 5);
  salvando = new Set<number>();
  formatarPlaca = formatarPlaca;

  constructor() {
    acompanharHora(() => this.carregar());
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.avisos.carregar();
  }

  ciente(aviso: AvisoViagem): void {
    this.salvando.add(aviso.id);
    this.service.ciente(aviso.id).subscribe({
      next: () => {
        this.salvando.delete(aviso.id);
        this.avisos.itens = this.avisos.itens.filter((a) => a.id !== aviso.id);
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
