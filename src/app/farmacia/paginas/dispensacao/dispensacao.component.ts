import { Component, inject, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';

import { RetiradaRecente } from '../../model/dispensacao';
import { ItemLote } from '../../model/item-lote';
import { PacienteResumo } from '../../../model/paciente';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { avisarAoSair } from '../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../templates/toast/toast.service';
import { ItensLoteComponent } from '../../templates/itens-lote/itens-lote.component';
import { hoje, inteiroPositivo, preenchido } from '../../../util/validacoes';
import { PacienteService } from '../../../paginas/paciente/paciente.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { HistoricoDispensacoesComponent } from './components/historico-dispensacoes/historico-dispensacoes.component';
import { QuemRetiraComponent } from './components/quem-retira/quem-retira.component';
import { ReceitaEscolhida, ReceitasHospitalComponent } from './components/receitas-hospital/receitas-hospital.component';
import { DispensacaoService } from './dispensacao.service';
import { documentoPaciente } from './util/documento-paciente';
import { receitaVazia } from './util/receita-digitada';
import { textoErro } from '../../../util/erros';

@Component({
  selector: 'app-dispensacao',
  imports: [
    BuscaSelectComponent, DatePipe, FormsModule, HistoricoDispensacoesComponent, ItensLoteComponent, NgFor, NgIf,
    QuemRetiraComponent, ReceitasHospitalComponent, RouterLink,
  ],
  templateUrl: './dispensacao.component.html',
})
export class DispensacaoComponent {
  private dispensacaoService = inject(DispensacaoService);
  private pacienteService = inject(PacienteService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  private itensLote = viewChild(ItensLoteComponent);
  private receitasHospital = viewChild(ReceitasHospitalComponent);

  // Campos de seleção: buscam no servidor, 20 por página, só cadastros ativos
  buscarPacientes = (texto: string, pagina: number) => this.pacienteService.listarResumos(pagina, 20, texto, true);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  // Com o documento, para não confundir pacientes de mesmo nome
  rotuloPaciente = (p: PacienteResumo) => `${p.nome} - ${documentoPaciente(p)}`;
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;

  hoje = hoje();

  unidadeSaudeId: number | null = null;
  pacienteId: number | null = null;
  receita = receitaVazia();
  observacao = '';
  // Receita da alta em uso: a data e o prescritor vêm dela e não mudam
  receitaId: number | null = null;
  itens: ItemLote[] = [];

  // O que o paciente já retirou e ainda está usando
  retiradas: RetiradaRecente[] = [];
  private consultaRetiradas?: Subscription;

  salvando = false;

  constructor() {
    avisarAoSair(() => this.mudou());
  }

  // Os lotes são da unidade: trocar esvazia os itens
  trocarUnidade(): void {
    if (this.receitaId) {
      this.deixarReceita();
      return;
    }
    this.mudarItens([]);
  }

  // A receita e os itens são do paciente: trocar limpa os dois, para não irem no nome de outro
  trocarPaciente(): void {
    this.receitaId = null;
    this.receita = receitaVazia();
    this.observacao = '';
    this.mudarItens([]);
  }

  // Entrega o que ainda falta; o farmacêutico pode trocar o lote e diminuir a quantidade
  usarReceita({ receita, itens }: ReceitaEscolhida): void {
    this.receitaId = receita.id;
    this.receita = {
      ...receitaVazia(), dataReceita: receita.emitidaEm.substring(0, 10), prescritor: receita.prescritor,
      registroPrescritor: receita.registroPrescritor ?? '',
    };
    this.observacao = receita.itens.some((i) => i.entregue > 0) ? 'Restante da receita' : '';
    this.mudarItens(itens);
    if (!itens.length) {
      this.toast.erro('Nenhum medicamento desta receita tem estoque nesta unidade.');
    }
  }

  deixarReceita(): void {
    this.receitaId = null;
    this.receita = receitaVazia();
    this.observacao = '';
    this.mudarItens([]);
  }

  mudarItens(itens: ItemLote[]): void {
    this.itens = itens;
    this.conferirRetiradas();
  }

  temMedicamento(): boolean {
    return this.itens.some((i) => i.lote.produto.tipo === 'MEDICAMENTO');
  }

  temControlado(): boolean {
    return this.itens.some((i) => i.lote.produto.listaControle);
  }

  // Mensagem do que falta para liberar o botão; vazia quando está tudo certo
  problema(): string {
    if (this.itens.length === 0) {
      return '';
    }
    if (this.itens.some((i) => !inteiroPositivo(i.quantidade) || i.quantidade > i.lote.quantidade)) {
      return 'Confira as quantidades: devem ser de 1 até o saldo do lote.';
    }
    if (this.itensLote()?.pendente) {
      return 'Há um produto escolhido que ainda não foi adicionado. Clique em Adicionar item ou limpe o campo.';
    }
    if (this.temMedicamento() && (!this.receita.dataReceita || !preenchido(this.receita.prescritor))) {
      return 'Informe a data da receita e o prescritor para dispensar medicamento.';
    }
    const r = this.receita;
    if (this.temControlado()) {
      if (!preenchido(r.numeroReceita) || !preenchido(r.registroPrescritor)) {
        return 'Medicamento controlado exige o número da receita e o conselho do prescritor.';
      }
      if (!preenchido(r.compradorNome) || !preenchido(r.compradorDocumento)) {
        return 'Medicamento controlado exige o nome e o documento de quem retira.';
      }
      if (this.itens.some((i) => i.lote.produto.listaControle && !i.diasTratamento)) {
        return 'Medicamento controlado exige os dias de tratamento. Remova o item e adicione com os dias.';
      }
    }
    if (this.receita.dataReceita > this.hoje) {
      return 'A data da receita não pode ser futura.';
    }
    if (this.retiradas.length > 0 && !preenchido(this.observacao)) {
      return 'Para dispensar de novo, informe o motivo na observação.';
    }
    return '';
  }

  private mudou(): boolean {
    const r = this.receita;
    return this.itens.length > 0 || !!this.itensLote()?.pendente || !!r.dataReceita
      || [r.numeroReceita, r.prescritor, r.registroPrescritor, this.observacao].some((texto) => preenchido(texto));
  }

  formValido(): boolean {
    return !!this.unidadeSaudeId && !!this.pacienteId && this.itens.length > 0 && !this.problema();
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    const r = this.receita;
    const controlado = this.temControlado();
    this.dispensacaoService.registrar({
      pacienteId: this.pacienteId!,
      unidadeSaudeId: this.unidadeSaudeId!,
      dataReceita: r.dataReceita || null,
      numeroReceita: r.numeroReceita.trim() || null,
      prescritor: r.prescritor.trim() || null,
      registroPrescritor: r.registroPrescritor.trim() || null,
      compradorNome: controlado ? r.compradorNome.trim() : null,
      compradorDocumento: controlado ? r.compradorDocumento.trim() : null,
      justificativa: (controlado && r.justificativa.trim()) || null,
      observacao: this.observacao.trim() || null,
      receitaId: this.receitaId,
      itens: this.itens.map((i) => ({
        loteId: i.lote.id, quantidade: i.quantidade, diasTratamento: i.diasTratamento,
      })),
    }).subscribe({
      next: (salva) => {
        this.toast.sucesso(`Dispensação registrada para ${salva.paciente.nome}.`);
        this.salvando = false;
        // Mantém a unidade para o próximo paciente da fila
        this.pacienteId = null;
        this.trocarPaciente();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
        // Outra unidade pode ter entregado neste meio-tempo
        this.conferirRetiradas();
      },
    });
  }

  // O item estornado volta a faltar na receita e pode deixar de contar como já retirado
  estornou(): void {
    this.conferirRetiradas();
    this.receitasHospital()?.carregar();
  }

  private conferirRetiradas(): void {
    this.consultaRetiradas?.unsubscribe();
    this.retiradas = [];
    const pacienteId = this.pacienteId;
    const produtos = [...new Set(this.itens.map((i) => i.lote.produto.id))];
    if (!pacienteId || produtos.length === 0) {
      return;
    }
    this.consultaRetiradas = forkJoin(produtos.map((id) => this.dispensacaoService.retiradaRecente(pacienteId, id)))
      .subscribe({
        next: (respostas) => (this.retiradas = respostas.filter((r) => r !== null)),
        // Sem o aviso na tela, a API ainda confere ao registrar
        error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
      });
  }
}
