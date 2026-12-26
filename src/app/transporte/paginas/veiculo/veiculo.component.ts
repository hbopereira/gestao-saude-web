import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { TIPOS_VEICULO } from '../../constantes/transporte';
import { Veiculo } from '../../model/transporte';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { formatarPlaca, inteiroPositivo, placaValida, preenchido } from '../../../util/validacoes';
import { VeiculoService } from './veiculo.service';
import { ErroCampoDirective } from '../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-veiculo',
  imports: [ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './veiculo.component.html',
})
export class VeiculoComponent implements OnInit {
  private veiculoService = inject(VeiculoService);
  private toast = inject(ToastService);

  tipos = TIPOS_VEICULO;
  formatarPlaca = formatarPlaca;
  nomeTipo = (valor: string) => this.tipos.find((t) => t.valor === valor)?.descricao ?? valor;

  veiculos: Veiculo[] = [];
  novo: Veiculo = this.veiculoVazio();
  editandoId: number | null = null;

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;
  salvando = false;
  campos: CamposComErro = {};

  busca = '';
  private esperaBusca?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.carregar();
  }

  // Espera o usuário parar de digitar e volta para a primeira página
  buscar(): void {
    clearTimeout(this.esperaBusca);
    this.esperaBusca = setTimeout(() => this.irParaPagina(0), 300);
  }

  carregar(): void {
    this.carregando = true;
    this.veiculoService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.veiculos = resposta.content;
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

  // Só marca a placa como inválida depois que o usuário digitou algo
  placaComErro(): boolean {
    return preenchido(this.novo.placa) && !placaValida(this.novo.placa);
  }

  formValido(): boolean {
    const v = this.novo;
    return placaValida(v.placa) && preenchido(v.modelo) && !!v.tipo && inteiroPositivo(v.capacidade) && v.capacidade! <= 100;
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    const veiculo = this.novo;
    const requisicao = this.editandoId !== null
      ? this.veiculoService.atualizar(this.editandoId, veiculo)
      : this.veiculoService.salvar(veiculo);
    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Veículo atualizado.' : 'Veículo cadastrado.');
        this.salvando = false;
        this.novoForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  editar(veiculo: Veiculo): void {
    this.toast.limpar();
    this.editandoId = veiculo.id!;
    this.campos = {};
    this.novo = { ...veiculo, placa: formatarPlaca(veiculo.placa) };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novoForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novo = this.veiculoVazio();
  }

  mudarSituacao(veiculo: Veiculo): void {
    this.toast.limpar();
    const requisicao = veiculo.ativo
      ? this.veiculoService.inativar(veiculo.id!)
      : this.veiculoService.atualizar(veiculo.id!, { ...veiculo, ativo: true });
    (requisicao as Observable<unknown>).subscribe({
      next: () => {
        this.toast.sucesso(`${veiculo.placa} ${veiculo.ativo ? 'inativado' : 'reativado'}.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private veiculoVazio(): Veiculo {
    return { placa: '', modelo: '', tipo: '', capacidade: null };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
    if (alteradoPorOutro(e)) {
      this.carregar();
    }
  }
}
