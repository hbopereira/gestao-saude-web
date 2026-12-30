import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TabelaCartoesDirective } from '../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { PacienteResumo } from '../../../../model/paciente';
import { PacienteService } from '../../../../paginas/paciente/paciente.service';
import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { formatarCns, formatarCpf, hoje, somarDias } from '../../../../util/validacoes';
import { FichaDigitada, Medico } from '../../../model/atendimento';
import { AtendimentoService } from '../atendimento.service';
import { AtendimentoAnteriorComponent } from '../components/atendimento-anterior/atendimento-anterior.component';
import { situacaoAnterior } from '../util/situacao-anterior';

const DIAS = 30;

// O histórico do que o médico atendeu no papel. O diagnóstico só aparece ao abrir, e a API registra quem abriu
@Component({
  selector: 'app-fichas-digitadas',
  imports: [AtendimentoAnteriorComponent, BuscaSelectComponent, DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './fichas-digitadas.component.html',
})
export class FichasDigitadasComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private pacienteService = inject(PacienteService);

  lista = new ListaPaginada<FichaDigitada>((pagina, tamanho) => this.atendimentoService.fichasDigitadas(
    { pacienteId: this.pacienteId, medicoId: this.medicoId, inicio: this.inicio, fim: this.fim }, pagina, tamanho));

  hoje = hoje();
  pacienteId: number | null = null;
  medicoId: number | null = null;
  inicio = somarDias(this.hoje, -DIAS);
  fim = '';
  aberta: FichaDigitada | null = null;

  situacao = situacaoAnterior;
  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto);
  // O documento diferencia pessoas de mesmo nome
  rotuloPaciente = (p: PacienteResumo) => `${p.nome} (${p.cpf ? formatarCpf(p.cpf) : formatarCns(p.cns)})`;
  buscarMedicos = (texto: string, pagina: number) => this.atendimentoService.medicos(texto, pagina);
  rotuloMedico = (m: Medico) => m.registroConselho ? `${m.nome} (${m.registroConselho})` : m.nome;

  ngOnInit(): void {
    this.pesquisar();
  }

  pesquisar(): void {
    this.lista.limpar();
    if (this.periodoValido()) {
      this.lista.ir(0);
    }
  }

  periodoValido(): boolean {
    return !this.inicio || !this.fim || this.inicio <= this.fim;
  }
}
