import { Component, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabelaCartoesDirective } from '../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { PacienteResumo } from '../../../../model/paciente';
import { PacienteService } from '../../../../paginas/paciente/paciente.service';
import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { hoje } from '../../../../util/validacoes';
import { AtendimentoAnterior } from '../../../model/atendimento';
import { AtendimentoService } from '../atendimento.service';
import { AtendimentoAnteriorComponent } from '../components/atendimento-anterior/atendimento-anterior.component';
import { situacaoAnterior } from '../util/situacao-anterior';

// Enquanto o ano é digitado, o campo já informa datas como 0002-12-30
const completa = (data: string) => !data || data >= '1900';

// Os atendimentos encerrados de um paciente, de qualquer data, ou de todos em um período. A API registra quem consultou
@Component({
  selector: 'app-anteriores',
  imports: [AtendimentoAnteriorComponent, BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './anteriores.component.html',
})
export class AnterioresComponent {
  private atendimentoService = inject(AtendimentoService);
  private pacienteService = inject(PacienteService);

  lista = new ListaPaginada<AtendimentoAnterior>((pagina, tamanho) =>
    this.atendimentoService.anteriores(this.pacienteId, this.inicio, this.fim, pagina, tamanho));

  pacienteId: number | null = null;
  inicio = '';
  fim = '';
  aberto: AtendimentoAnterior | null = null;

  hoje = hoje();
  situacao = situacaoAnterior;
  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto);
  rotuloPaciente = (p: PacienteResumo) => p.nome + (p.cpf ? ` - CPF ${p.cpf}` : p.cns ? ` - SUS ${p.cns}` : '');

  // Limpa antes, para nunca mostrar os atendimentos de outro paciente
  pesquisar(): void {
    this.lista.limpar();
    if (this.podeListar()) {
      this.lista.ir(0);
    }
  }

  // O paciente ou o período inteiro: sem paciente, uma data só traria atendimentos demais
  filtrou(): boolean {
    return !!this.pacienteId || (!!this.inicio && !!this.fim);
  }

  podeListar(): boolean {
    return this.filtrou() && this.periodoValido() && completa(this.inicio) && completa(this.fim);
  }

  periodoValido(): boolean {
    return !this.inicio || !this.fim || this.inicio <= this.fim;
  }
}
