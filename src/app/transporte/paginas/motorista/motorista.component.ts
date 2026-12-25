import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { CATEGORIAS_CNH } from '../../constantes/transporte';
import { Motorista } from '../../model/transporte';
import { MascaraDirective } from '../../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../../templates/toast/toast.service';
import { cpfValido, formatarCpf, formatarTelefone, hoje, preenchido } from '../../../util/validacoes';
import { MotoristaService } from './motorista.service';
import { CelularMotoristaComponent } from './components/celular-motorista/celular-motorista.component';
import { ErroCampoDirective } from '../../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, camposComErro, textoErro } from '../../../util/erros';

@Component({
  selector: 'app-motorista',
  imports: [CelularMotoristaComponent, DatePipe, ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './motorista.component.html',
})
export class MotoristaComponent implements OnInit {
  private motoristaService = inject(MotoristaService);
  private toast = inject(ToastService);

  categorias = CATEGORIAS_CNH;
  formatarCpf = formatarCpf;
  formatarTelefone = formatarTelefone;
  hoje = hoje();

  motoristas: Motorista[] = [];
  novo: Motorista = this.motoristaVazio();
  editandoId: number | null = null;
  // Motorista com a janela do celular aberta
  configurando: Motorista | null = null;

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
    this.motoristaService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.motoristas = resposta.content;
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

  // Só marca o campo como inválido depois que o usuário digitou algo
  cpfComErro(): boolean {
    return preenchido(this.novo.cpf) && !cpfValido(this.novo.cpf);
  }

  cnhComErro(): boolean {
    return preenchido(this.novo.cnh) && !this.cnhValida();
  }

  cnhValida(): boolean {
    return /^\d{11}$/.test(this.novo.cnh.trim());
  }

  formValido(): boolean {
    const m = this.novo;
    return preenchido(m.nome) && cpfValido(m.cpf) && this.cnhValida() && !!m.categoriaCnh && !!m.validadeCnh;
  }

  salvar(): void {
    if (!this.formValido() || this.salvando) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();
    const motorista: Motorista = { ...this.novo, cnh: this.novo.cnh.trim(), telefone: this.novo.telefone?.trim() || null };
    const requisicao = this.editandoId !== null
      ? this.motoristaService.atualizar(this.editandoId, motorista)
      : this.motoristaService.salvar(motorista);
    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Motorista atualizado.' : 'Motorista cadastrado.');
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

  editar(motorista: Motorista): void {
    this.toast.limpar();
    this.editandoId = motorista.id!;
    this.campos = {};
    this.novo = { ...motorista, cpf: formatarCpf(motorista.cpf), telefone: formatarTelefone(motorista.telefone) };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novoForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novo = this.motoristaVazio();
  }

  mudarSituacao(motorista: Motorista): void {
    this.toast.limpar();
    const requisicao = motorista.ativo
      ? this.motoristaService.inativar(motorista.id!)
      : this.motoristaService.atualizar(motorista.id!, { ...motorista, ativo: true });
    (requisicao as Observable<unknown>).subscribe({
      next: () => {
        this.toast.sucesso(`${motorista.nome} ${motorista.ativo ? 'inativado' : 'reativado'}.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private motoristaVazio(): Motorista {
    return { nome: '', cpf: '', telefone: '', cnh: '', categoriaCnh: '', validadeCnh: '' };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
  }
}
