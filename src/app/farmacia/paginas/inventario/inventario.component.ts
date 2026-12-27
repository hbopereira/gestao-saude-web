import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgFor, NgIf, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { Inventario, InventarioItem, ResumoInventario } from '../../model/inventario';
import { ProdutoResumo } from '../../model/produto';
import { Relatorio } from '../../../model/relatorio';
import { UnidadeSaudeResumo } from '../../model/unidade-saude';
import { BuscaSelectComponent } from '../../../templates/busca-select/busca-select.component';
import { EstornoComponent } from '../../../templates/estorno/estorno.component';
import { FolhaRelatorioComponent } from '../../../templates/folha-relatorio/folha-relatorio.component';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { ListaPaginada } from '../../../util/lista-paginada';
import { inteiroPositivo, preenchido } from '../../../util/validacoes';
import { ProdutoService } from '../produto/produto.service';
import { UnidadeSaudeService } from '../unidade-saude/unidade-saude.service';
import { InventarioService } from './inventario.service';
import { textoErro } from '../../../util/erros';

@Component({
  selector: 'app-inventario',
  imports: [
    BuscaSelectComponent, DatePipe, DecimalPipe, EstornoComponent, FolhaRelatorioComponent, FormsModule, NgClass,
    NgFor, NgIf, NgTemplateOutlet, PaginacaoComponent, TabelaCartoesDirective,
  ],
  templateUrl: './inventario.component.html',
})
export class InventarioComponent implements OnInit {
  private inventarioService = inject(InventarioService);
  private produtoService = inject(ProdutoService);
  private unidadeSaudeService = inject(UnidadeSaudeService);
  private toast = inject(ToastService);

  // Inclui inativos, que ainda podem ter estoque para contar
  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto);
  buscarProdutos = (texto: string, pagina: number) => this.produtoService.listarResumos(pagina, 20, texto);
  rotuloUnidade = (u: UnidadeSaudeResumo) => u.nome;
  nomeProduto = (p: ProdutoResumo) => [p.nome, p.concentracao].filter(Boolean).join(' ');

  salvando = false;

  // Lista de inventários
  inventarios = new ListaPaginada<Inventario>((pagina, tamanho) =>
    this.inventarioService.listar(pagina, tamanho), 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  unidadeSaudeId: number | null = null;

  // Inventário escolhido, com a contagem na tela
  atual: Inventario | null = null;
  resumo: ResumoInventario | null = null;
  situacao = '';
  busca = '';
  lotes = new ListaPaginada<InventarioItem>((pagina, tamanho) => {
    this.contouNaPagina = false;
    return this.inventarioService.itens(this.atual!.id, pagina, tamanho, this.situacao, this.busca);
  }, 20, { aoFalhar: (erro) => this.toast.erro(erro) });
  // Itens com a contagem sendo gravada
  gravando = new Set<number>();
  private contouNaPagina = false;
  private consultaResumo?: Subscription;

  incluindo = false;
  novo = this.novoVazio();

  folha: Relatorio | null = null;

  confirmacao: 'CONCLUIR' | 'CANCELAR' | null = null;
  erroConfirmacao = '';

  ngOnInit(): void {
    this.inventarios.carregar();
  }

  // ----- Lista -----

  abrir(): void {
    if (!this.unidadeSaudeId || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.abrir(this.unidadeSaudeId).subscribe({
      next: (inventario) => {
        this.salvando = false;
        this.unidadeSaudeId = null;
        this.escolher(inventario);
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  escolher(inventario: Inventario): void {
    this.toast.limpar();
    this.atual = inventario;
    this.situacao = '';
    this.busca = '';
    this.incluindo = false;
    this.novo = this.novoVazio();
    this.lotes.ir(0);
    this.carregarResumo();
  }

  voltar(): void {
    this.consultaResumo?.unsubscribe();
    this.atual = null;
    this.resumo = null;
    this.lotes.limpar();
    this.toast.limpar();
    this.inventarios.ir(0);
  }

  // ----- Contagem -----

  aberto(): boolean {
    return this.atual?.status === 'ABERTO';
  }

  // Em "A contar", os contados saem da lista e os seguintes ocupam esta mesma página
  mudarPagina(pagina: number): void {
    const avancou = pagina > this.lotes.pagina;
    this.lotes.ir(this.situacao === 'A_CONTAR' && this.contouNaPagina && avancou ? this.lotes.pagina : pagina);
  }

  // Grava ao sair do campo; se não der certo, o campo volta ao que está gravado
  contar(item: InventarioItem, campo: HTMLInputElement): void {
    const quantidade = campo.value === '' ? null : Number(campo.value);
    const desfazer = (mensagem: string) => {
      this.toast.erro(`${this.nomeProduto(item.lote.produto)}, lote ${item.lote.numero}: ${mensagem}`);
      campo.value = item.quantidadeContada?.toString() ?? '';
    };
    if (campo.validity.badInput || (quantidade !== null && !inteiroPositivo(quantidade, true))) {
      desfazer('digite um número inteiro, zero ou maior.');
      return;
    }
    this.toast.limpar();
    this.gravando.add(item.id);
    this.inventarioService.contar(this.atual!.id, item.id, quantidade).subscribe({
      next: (gravado) => {
        this.lotes.itens = this.lotes.itens.map((i) => (i.id === gravado.id ? gravado : i));
        this.contouNaPagina = true;
        this.gravando.delete(item.id);
        this.carregarResumo();
      },
      error: (e: HttpErrorResponse) => {
        desfazer(textoErro(e));
        this.gravando.delete(item.id);
      },
    });
  }

  // Enter passa para o próximo campo da lista
  proximo(campo: HTMLInputElement): void {
    const campos = Array.from(document.querySelectorAll<HTMLInputElement>('.contagem'));
    campos[campos.indexOf(campo) + 1]?.focus();
  }

  novoValido(): boolean {
    return !!this.novo.produtoId && preenchido(this.novo.numeroLote) && !!this.novo.validade;
  }

  incluir(): void {
    if (!this.novoValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.toast.limpar();
    this.inventarioService.incluir(this.atual!.id, {
      produtoId: this.novo.produtoId!,
      numeroLote: this.novo.numeroLote.trim(),
      validade: this.novo.validade,
    }).subscribe({
      next: (item) => {
        this.toast.sucesso(`Lote ${item.lote.numero} incluído. Digite a quantidade contada.`);
        this.salvando = false;
        this.incluindo = false;
        this.novo = this.novoVazio();
        // Mostra o lote incluído, pronto para contar
        this.situacao = '';
        this.busca = item.lote.numero;
        this.lotes.ir(0);
        this.carregarResumo();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }

  // ----- Folha e conclusão -----

  abrirFolha(): void {
    this.toast.limpar();
    this.inventarioService.folha(this.atual!.id).subscribe({
      next: (folha) => (this.folha = folha),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  imprimir(): void {
    window.print();
  }

  pedirConfirmacao(acao: 'CONCLUIR' | 'CANCELAR'): void {
    this.toast.limpar();
    this.erroConfirmacao = '';
    this.confirmacao = acao;
  }

  textoConfirmacao(): string {
    if (this.confirmacao === 'CANCELAR') {
      return 'As contagens digitadas são descartadas e o estoque não muda.';
    }
    const r = this.resumo!;
    const semContar = r.total - r.contados;
    return (r.divergentes ? `Lotes com o saldo acertado: ${r.divergentes}.` : 'Nenhuma diferença: o estoque não muda.')
      + (semContar ? ` Lotes sem contagem, que ficam como estão: ${semContar}.` : '');
  }

  confirmar(texto: string): void {
    const concluir = this.confirmacao === 'CONCLUIR';
    const id = this.atual!.id;
    this.salvando = true;
    this.erroConfirmacao = '';
    (concluir ? this.inventarioService.concluir(id, texto || null) : this.inventarioService.cancelar(id, texto))
      .subscribe({
        next: (inventario) => {
          this.salvando = false;
          this.confirmacao = null;
          this.escolher(inventario);
          this.toast.sucesso(concluir ? 'Inventário concluído. O estoque foi acertado.' : 'Inventário cancelado.');
        },
        error: (e: HttpErrorResponse) => {
          this.erroConfirmacao = textoErro(e);
          this.salvando = false;
        },
      });
  }

  private carregarResumo(): void {
    this.consultaResumo?.unsubscribe();
    this.consultaResumo = this.inventarioService.resumo(this.atual!.id).subscribe({
      next: (resumo) => (this.resumo = resumo),
      error: (e: HttpErrorResponse) => this.toast.erro(textoErro(e)),
    });
  }

  private novoVazio() {
    return { produtoId: null as number | null, numeroLote: '', validade: '' };
  }
}
