import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { PacienteResumo } from '../../../model/paciente';
import { PacienteService } from '../../../paginas/paciente/paciente.service';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { textoErro } from '../../../util/erros';
import { AcessoFicha } from '../../model/atendimento';
import { AcessoFichaService } from './acesso-ficha.service';

// Quem abriu a ficha de cada paciente; só o administrador vê
@Component({
  selector: 'app-acesso-ficha',
  imports: [BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './acesso-ficha.component.html',
})
export class AcessoFichaComponent implements OnInit {
  private acessoService = inject(AcessoFichaService);
  private pacienteService = inject(PacienteService);
  private toast = inject(ToastService);

  acessos: AcessoFicha[] = [];
  pacienteId: number | null = null;
  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;
  carregando = false;

  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto);
  rotuloPaciente = (p: PacienteResumo) => p.nome;

  ngOnInit(): void {
    this.carregar();
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.acessoService.listar(this.pagina, this.tamanho, this.pacienteId).subscribe({
      next: (resposta) => {
        this.acessos = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
      },
    });
  }
}
