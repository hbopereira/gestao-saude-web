import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import {
  TIPOS_SAIDA, TIPOS_SAIDA_ACEITAM_VENCIDO, TIPOS_SAIDA_COM_MOTIVO, TIPOS_SAIDA_MANUAL,
} from '../../constantes/tipos-saida';
import { Lote } from '../../model/lote';
import { Produto } from '../../model/produto';
import { SaidaEstoque } from '../../model/saida-estoque';
import { UnidadeSaude } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { inteiroPositivo, preenchido } from '../../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { SaldoLoteService } from '../saldo-lote/saldo-lote.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { SaidaEstoqueService } from './saida-estoque.service';

interface NovaSaida {
  unidadeSaudeId: number | null;
  produtoId: number | null;
  loteId: number | null;
  tipo: string;
  quantidade: number | null;
  observacao: string;
}

@Component({
  selector: 'app-saida-estoque',
  imports: [
    BuscaSelectComponent, DatePipe, EstornoComponent, FormsModule, NgFor, NgIf, PaginacaoComponent,
    TabelaCartoesDirective,
  ],
  templateUrl: './saida-estoque.component.html',
})
export class SaidaEstoqueComponent implements OnInit {
  private saidaService = inject(SaidaEstoqueService);
  private saldoLoteService = inject(SaldoLoteService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Campos de seleção: buscam no servidor, 20 por página, só cadastros ativos
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listar(pagina, 20, texto, true);
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listar(pagina, 20, texto, true);
  rotuloProduto = (p: Produto) => this.nomeProduto(p);
  rotuloUnidade = (u: UnidadeSaude) => u.nome;

  tipos = TIPOS_SAIDA_MANUAL;

  // Lotes com saldo do produto na unidade, do que vence primeiro ao último
  lotes: Lote[] = [];

  saidas: SaidaEstoque[] = [];
  novaSaida: NovaSaida = this.saidaVazia();

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;
  carregandoLotes = false;
  salvando = false;

  // Saída escolhida para estorno; com ela preenchida, a janela de confirmação aparece
  estornando: SaidaEstoque | null = null;
  salvandoEstorno = false;
  erroEstorno = '';

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.saidaService.listar(this.pagina, this.tamanho).subscribe({
      next: (resposta) => {
        this.saidas = resposta.content;
        this.totalPaginas = resposta.page.totalPages;
        this.totalRegistros = resposta.page.totalElements;
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregando = false;
      },
    });
  }

  irParaPagina(pagina: number): void {
    this.pagina = pagina;
    this.carregar();
  }

  // Chamado ao trocar unidade ou produto
  carregarLotes(): void {
    const { unidadeSaudeId, produtoId } = this.novaSaida;
    this.lotes = [];
    this.novaSaida.loteId = null;
    if (!unidadeSaudeId || !produtoId) {
      return;
    }
    this.carregandoLotes = true;
    // Só lotes com saldo, filtrados no servidor, do que vence primeiro (FEFO)
    this.saldoLoteService.listar(0, 50, produtoId, unidadeSaudeId, true).subscribe({
      next: (resposta) => {
        this.lotes = resposta.content;
        // Sugere o que vence primeiro e ainda está na validade
        this.novaSaida.loteId = this.lotes.find((l) => !this.vencido(l))?.id ?? null;
        this.carregandoLotes = false;
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.carregandoLotes = false;
      },
    });
  }

  loteSelecionado(): Lote | undefined {
    return this.lotes.find((l) => l.id === this.novaSaida.loteId);
  }

  vencido(lote: Lote): boolean {
    return lote.validade < new Date().toLocaleDateString('sv-SE');
  }

  exigeMotivo(): boolean {
    return TIPOS_SAIDA_COM_MOTIVO.includes(this.novaSaida.tipo);
  }

  // Mensagem de bloqueio mostrada antes de enviar; vazia quando está tudo certo
  problema(): string {
    const lote = this.loteSelecionado();
    if (!lote) {
      return '';
    }
    if (this.vencido(lote) && !TIPOS_SAIDA_ACEITAM_VENCIDO.includes(this.novaSaida.tipo)) {
      return 'Lote vencido: registre a saída como Vencimento ou Perda.';
    }
    if ((this.novaSaida.quantidade ?? 0) > (lote.quantidade ?? 0)) {
      return `Quantidade maior que o saldo do lote (${lote.quantidade}).`;
    }
    return '';
  }

  formValido(): boolean {
    const s = this.novaSaida;
    return !!s.loteId && !!s.tipo && inteiroPositivo(s.quantidade)
      && (!this.exigeMotivo() || preenchido(s.observacao)) && !this.problema();
  }

  salvarSaida(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();

    const s = this.novaSaida;
    const saida: SaidaEstoque = {
      lote: { id: s.loteId! },
      tipo: s.tipo,
      quantidade: s.quantidade!,
      observacao: s.observacao.trim() || null,
    };

    this.saidaService.salvar(saida).subscribe({
      next: (salva) => {
        const lote = salva.lote as Lote;
        this.toast.sucesso(`Saída registrada. Saldo do lote ${lote.numero}: ${lote.quantidade}.`);
        this.salvando = false;
        // Mantém unidade, produto e tipo para a próxima saída; o saldo dos lotes é recarregado
        this.novaSaida = { ...this.saidaVazia(), unidadeSaudeId: s.unidadeSaudeId, produtoId: s.produtoId, tipo: s.tipo };
        this.carregarLotes();
        this.pagina = 0;
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.salvando = false;
      },
    });
  }

  descricaoTipo(valor: string): string {
    return TIPOS_SAIDA.find((t) => t.valor === valor)?.descricao ?? valor;
  }

  abrirEstorno(saida: SaidaEstoque): void {
    this.toast.limpar();
    this.erroEstorno = '';
    this.estornando = saida;
  }

  descricaoEstorno(e: SaidaEstoque): string {
    return `${e.quantidade} de ${this.nomeProduto((e.lote as Lote).produto)}, lote ${(e.lote as Lote).numero}. A quantidade volta para o saldo do lote.`;
  }

  confirmarEstorno(motivo: string): void {
    this.salvandoEstorno = true;
    this.erroEstorno = '';
    this.saidaService.estornar(this.estornando!.id!, motivo).subscribe({
      next: (estornada) => {
        const lote = estornada.lote as Lote;
        this.toast.sucesso(`Saída estornada. Saldo do lote ${lote.numero}: ${lote.quantidade}.`);
        this.salvandoEstorno = false;
        this.estornando = null;
        // O saldo mudou: atualiza os lotes do formulário
        this.carregarLotes();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.erroEstorno = this.textoErro(e);
        this.salvandoEstorno = false;
      },
    });
  }

  nomeProduto(produto: Produto | { id: number }): string {
    const p = produto as Produto;
    return [p.nome, p.concentracao].filter(Boolean).join(' ');
  }

  private saidaVazia(): NovaSaida {
    return { unidadeSaudeId: null, produtoId: null, loteId: null, tipo: 'CONSUMO', quantidade: null, observacao: '' };
  }

  // Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(this.textoErro(e));
  }

  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
