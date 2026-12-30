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
import { ItemSaida } from '../../../model/alta';
import { ItemFila, ResumoAtendimentos, StatusAtendimento } from '../../../model/atendimento';
import { ConfiguracaoHospitalService } from '../../configuracao-hospital/configuracao-hospital.service';
import { DocumentoImpressoComponent } from '../../documento/components/documento-impresso/documento-impresso.component';
import { EmitirComparecimentoComponent } from '../../documento/components/emitir-comparecimento/emitir-comparecimento.component';
import { ListaRetornoComponent } from '../../retorno/components/lista-retorno/lista-retorno.component';
import { AtendimentoService } from '../atendimento.service';
import { FichaImpressaComponent } from '../components/ficha-impressa/ficha-impressa.component';
import { FilaComponent } from '../components/fila/fila.component';
import { SaidasComponent } from '../components/saidas/saidas.component';
import { NovoPacienteComponent } from '../components/novo-paciente/novo-paciente.component';

@Component({
  selector: 'app-recepcao',
  imports: [BuscaSelectComponent, DocumentoImpressoComponent, EmitirComparecimentoComponent, EstornoComponent, FichaImpressaComponent, FilaComponent,
    FormsModule, ListaRetornoComponent, NgFor, NgIf, NovoPacienteComponent, SaidasComponent],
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
  // O médico do plantão atende na folha
  noPapel = false;
  salvando = false;
  passando = false;

  // Declaração de comparecimento: de quem é, e a que está na tela para imprimir
  declarando: { id: number; pacienteNome: string; chegadaEm: string; encerradoEm: string | null } | null = null;
  documento: number | null = null;
  // Atendimento com a ficha de papel aberta para imprimir
  imprimindo: number | null = null;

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

  // Quem vai ser atendido no papel já sai com a ficha impressa
  receber(): void {
    if (!this.valido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.atendimentoService.receber(this.pacienteId!, this.queixa.trim(), this.noPapel).subscribe({
      next: (criado) => {
        this.toast.sucesso(`Senha ${criado.senha}. ${this.noPapel ? 'A ficha ficou em Fichas para digitar.' : 'Paciente enviado para a classificação.'}`);
        if (criado.fichaPendente) {
          this.toast.erro(`A ficha de papel anterior deste paciente, senha ${criado.fichaPendente}, ainda não foi digitada. Avise a enfermagem.`);
        }
        this.pacienteId = null;
        this.pacienteNovo = null;
        this.queixa = '';
        this.imprimindo = this.noPapel ? criado.id : null;
        this.noPapel = false;
        this.salvando = false;
        this.fila().mostrarInicio();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  abrirComparecimento(item: ItemFila | ItemSaida): void {
    this.toast.limpar();
    this.declarando = {
      id: item.id, pacienteNome: item.pacienteNome, chegadaEm: item.chegadaEm, encerradoEm: 'encerradoEm' in item ? item.encerradoEm : null,
    };
  }

  comparecimentoEmitido(id: number): void {
    this.declarando = null;
    this.documento = id;
  }

  passarParaPapel(item: ItemFila): void {
    this.passando = true;
    this.toast.limpar();
    this.atendimentoService.passarParaPapel(item.id).subscribe({
      next: () => {
        this.toast.sucesso(`Senha ${item.senha} no papel. A ficha ficou em Fichas para digitar.`);
        this.passando = false;
        this.imprimindo = item.id;
        this.fila().carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.passando = false;
        // O médico pode ter chamado enquanto a lista estava na tela
        this.fila().carregar();
      },
    });
  }

  naEspera(item: ItemFila): boolean {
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
