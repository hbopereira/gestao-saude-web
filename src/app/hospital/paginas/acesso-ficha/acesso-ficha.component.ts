import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { PacienteResumo } from '../../../model/paciente';
import { PacienteService } from '../../../paginas/paciente/paciente.service';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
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

  acessos = new ListaPaginada<AcessoFicha>((pagina, tamanho) =>
    this.acessoService.listar(pagina, tamanho, this.pacienteId), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  pacienteId: number | null = null;

  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto);
  rotuloPaciente = (p: PacienteResumo) => p.nome;

  ngOnInit(): void {
    this.acessos.carregar();
  }
}
