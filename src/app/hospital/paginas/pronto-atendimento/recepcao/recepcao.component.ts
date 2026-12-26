import { Component, OnInit, inject, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { PacienteResumo } from '../../../../model/paciente';
import { PacienteService } from '../../../../paginas/paciente/paciente.service';
import { BuscaSelectComponent } from '../../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../../templates/estorno/estorno.component';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { formatarCns, formatarCpf, preenchido } from '../../../../util/validacoes';
import { ItemFila, ResumoAtendimentos, StatusAtendimento } from '../../../model/atendimento';
import { ConfiguracaoHospitalService } from '../../configuracao-hospital/configuracao-hospital.service';
import { ListaRetornoComponent } from '../../retorno/components/lista-retorno/lista-retorno.component';
import { AtendimentoService } from '../atendimento.service';
import { FilaComponent } from '../components/fila/fila.component';
import { SaidasComponent } from '../components/saidas/saidas.component';
import { NovoPacienteComponent } from '../components/novo-paciente/novo-paciente.component';

@Component({
  selector: 'app-recepcao',
  imports: [BuscaSelectComponent, EstornoComponent, FilaComponent, FormsModule, ListaRetornoComponent, NgFor, NgIf, NovoPacienteComponent,
    SaidasComponent],
  templateUrl: './recepcao.component.html',
})
export class RecepcaoComponent implements OnInit {
  private atendimentoService = inject(AtendimentoService);
  private configuracaoService = inject(ConfiguracaoHospitalService);
  private pacienteService = inject(PacienteService);
  private toast = inject(ToastService);

  private fila = viewChild.required(FilaComponent);

  abas: { valor: 'fila' | 'saidas' | 'retornos'; descricao: string }[] = [
    { valor: 'fila', descricao: 'No hospital agora' },
    { valor: 'saidas', descricao: 'Saíram desde ontem' },
    { valor: 'retornos', descricao: 'Retornos marcados' },
  ];
  aba: 'fila' | 'saidas' | 'retornos' = 'fila';

  // Todos os que estão no hospital
  todos: StatusAtendimento[] = [];
  resumo: ResumoAtendimentos | null = null;
  enderecoTv = '';

  pacienteId: number | null = null;
  pacienteNovo: PacienteResumo | null = null;
  cadastrando = false;
  queixa = '';
  salvando = false;

  desistindo: ItemFila | null = null;
  salvandoDesistencia = false;
  erroDesistencia = '';

  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto, true);
  // O documento diferencia pessoas de mesmo nome
  rotuloPaciente = (p: PacienteResumo) => `${p.nome} (${p.cpf ? formatarCpf(p.cpf) : formatarCns(p.cns)})`;

  ngOnInit(): void {
    this.configuracaoService.enderecoTv().subscribe({
      next: (endereco) => (this.enderecoTv = endereco),
      // Só o botão da TV deixa de aparecer
      error: () => {},
    });
  }

  carregarResumo(): void {
    this.atendimentoService.resumo().subscribe({ next: (resumo) => (this.resumo = resumo), error: () => {} });
  }

  usarPaciente(paciente: PacienteResumo): void {
    this.pacienteNovo = paciente;
    this.pacienteId = paciente.id;
    this.cadastrando = false;
  }

  valido(): boolean {
    return !!this.pacienteId && preenchido(this.queixa);
  }

  receber(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.atendimentoService.receber(this.pacienteId!, this.queixa.trim()).subscribe({
      next: (criado) => {
        this.toast.sucesso(`Senha ${criado.senha}. Paciente enviado para a classificação.`);
        this.pacienteId = null;
        this.pacienteNovo = null;
        this.queixa = '';
        this.salvando = false;
        this.fila().carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  podeDesistir(item: ItemFila): boolean {
    return item.status === 'AGUARDANDO_CLASSIFICACAO' || item.status === 'AGUARDANDO_MEDICO';
  }

  abrirDesistencia(item: ItemFila): void {
    this.toast.limpar();
    this.erroDesistencia = '';
    this.desistindo = item;
  }

  confirmarDesistencia(motivo: string): void {
    this.salvandoDesistencia = true;
    this.erroDesistencia = '';
    this.atendimentoService.desistir(this.desistindo!.id, motivo).subscribe({
      next: () => {
        this.toast.sucesso(`Senha ${this.desistindo!.senha} retirada da fila.`);
        this.desistindo = null;
        this.salvandoDesistencia = false;
        this.fila().carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroDesistencia = textoErro(e);
        this.salvandoDesistencia = false;
      },
    });
  }
}
