import { Component, ElementRef, OnInit, input, viewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { textoTamanho } from '../../../../../util/arquivos';
import { preenchido } from '../../../../../util/validacoes';
import { ExameFicha, SituacaoExameFicha } from '../../../../model/exame';
import { BuscaExameComponent } from '../../../exame/components/busca-exame/busca-exame.component';
import { ListaExamesComponent } from '../../../exame/components/lista-exames/lista-exames.component';
import { ANEXO_ACEITOS, ANEXO_MAXIMO_POR_EXAME } from '../../../exame/constantes/exame';
import { FiltroExame } from '../../../exame/exame.service';
import { prepararAnexo } from '../../../exame/util/anexo';
import { SITUACOES_EXAME_FICHA } from '../../constantes/situacoes-exame-ficha';

// Os exames anotados na ficha de papel. Os arquivos só são enviados depois de registrar o atendimento
@Component({
  selector: 'app-exames-ficha',
  imports: [BuscaExameComponent, FormsModule, ListaExamesComponent, NgFor, NgIf],
  templateUrl: './exames-ficha.component.html',
})
export class ExamesFichaComponent implements OnInit {
  atendimentoId = input.required<number>();
  // A lista da ficha: incluir e remover alteram a própria
  itens = input.required<ExameFicha[]>();

  private busca = viewChild.required(BuscaExameComponent);
  private campo = viewChild<ElementRef<HTMLInputElement>>('campo');

  situacoes = SITUACOES_EXAME_FICHA;
  aceitos = ANEXO_ACEITOS.join(',');
  tamanho = textoTamanho;

  pendentes: FiltroExame = {};
  temPendentes = false;

  nome = '';
  situacao: SituacaoExameFicha | null = null;
  resultado = '';
  arquivos: File[] = [];
  ondeFazer = '';
  preparando = false;
  erro = '';

  ngOnInit(): void {
    this.pendentes = { anterioresA: this.atendimentoId(), status: ['PEDIDO', 'FEITO'] };
  }

  valido(): boolean {
    return preenchido(this.nome) && !!this.situacao && !this.preparando && this.itens().length < 20
      && (this.situacao !== 'RESULTADO' || preenchido(this.resultado) || this.arquivos.length > 0);
  }

  // Digitado mas ainda fora da lista: a ficha não pode ser registrada sem ele por engano
  emEdicao(): boolean {
    return preenchido(this.nome) || preenchido(this.resultado) || this.arquivos.length > 0 || this.preparando;
  }

  descricao(e: ExameFicha): string {
    if (e.situacao === 'RESULTADO') {
      const arquivos = e.arquivos.length === 1 ? '1 arquivo' : `${e.arquivos.length} arquivos`;
      return e.arquivos.length ? `Com resultado, ${arquivos}` : 'Com resultado';
    }
    const texto = this.situacoes.find((s) => s.valor === e.situacao)!.descricao;
    return e.ondeFazer ? `${texto}, em ${e.ondeFazer}` : texto;
  }

  async escolherArquivos(escolhidos: FileList | File[] | null): Promise<void> {
    if (!escolhidos?.length || this.preparando) {
      return;
    }
    this.preparando = true;
    this.erro = '';
    try {
      for (const arquivo of Array.from(escolhidos)) {
        if (this.arquivos.length >= ANEXO_MAXIMO_POR_EXAME) {
          throw new Error(`Cada exame aceita até ${ANEXO_MAXIMO_POR_EXAME} arquivos.`);
        }
        this.arquivos = [...this.arquivos, await prepararAnexo(arquivo)];
      }
    } catch (e) {
      this.erro = (e as Error).message;
    }
    this.preparando = false;
    // Permite escolher o mesmo arquivo de novo
    const campo = this.campo()?.nativeElement;
    if (campo) {
      campo.value = '';
    }
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    const comResultado = this.situacao === 'RESULTADO';
    this.itens().push({
      nome: this.busca().nomeDaLista(this.nome), situacao: this.situacao!, resultado: (comResultado && this.resultado.trim()) || null,
      ondeFazer: (this.situacao === 'DEPOIS' && this.ondeFazer.trim()) || null, arquivos: comResultado ? this.arquivos : [],
    });
    this.nome = this.resultado = this.ondeFazer = this.erro = '';
    this.situacao = null;
    this.arquivos = [];
    this.busca().limpar();
  }

  remover(indice: number): void {
    this.itens().splice(indice, 1);
  }
}
