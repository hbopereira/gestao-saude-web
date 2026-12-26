import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription, switchMap } from 'rxjs';

import { ItemPaciente, Paciente } from '../../model/paciente';
import { ADMIN, FARMACIA } from '../../constantes/perfis';
import { AuthService } from '../../seguranca/auth.service';
import { MascaraDirective } from '../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../templates/toast/toast.service';
import { cnsValido, cpfValido, formatarCns, formatarCpf, formatarTelefone, hoje, preenchido } from '../../util/validacoes';
import { DadosSusComponent } from './components/dados-sus/dados-sus.component';
import { PacienteService } from './paciente.service';
import { ErroCampoDirective } from '../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../util/erros';

@Component({
  selector: 'app-paciente',
  imports: [DadosSusComponent, DatePipe, ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './paciente.component.html',
  styleUrl: './paciente.component.css',
})
export class PacienteComponent implements OnInit {
  // Inativar e reativar; o hospital só edita os dados
  mudaSituacao = inject(AuthService).temPerfil([ADMIN, FARMACIA]);
  private pacienteService = inject(PacienteService);
  private toast = inject(ToastService);

  formatarCpf = formatarCpf;
  formatarTelefone = formatarTelefone;
  formatarCns = formatarCns;
  hoje = hoje();

  pacientes: ItemPaciente[] = [];
  private abrindo?: Subscription;
  novoPaciente: Paciente = this.pacienteVazio();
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
    this.esperaBusca = setTimeout(() => {
      this.pagina = 0;
      this.carregar();
    }, 300);
  }

  carregar(): void {
    this.carregando = true;
    this.pacienteService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.pacientes = resposta.content;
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

  // Só marca o documento como inválido depois que o usuário digitou algo
  cpfComErro(): boolean {
    return preenchido(this.novoPaciente.cpf) && !cpfValido(this.novoPaciente.cpf);
  }

  cnsComErro(): boolean {
    return preenchido(this.novoPaciente.cns) && !cnsValido(this.novoPaciente.cns);
  }

  formValido(): boolean {
    const p = this.novoPaciente;
    return preenchido(p.nome) && !!p.dataNascimento && p.dataNascimento <= this.hoje
      && (preenchido(p.cpf) || preenchido(p.cns)) && !this.cpfComErro() && !this.cnsComErro();
  }

  salvarPaciente(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    // Campos opcionais vazios vão como nulo
    const p = this.novoPaciente;
    const paciente: Paciente = {
      ...p,
      cpf: p.cpf?.trim() || null,
      cns: p.cns?.trim() || null,
      nomeMae: p.nomeMae?.trim() || null,
      telefone: p.telefone?.trim() || null,
      endereco: p.endereco?.trim() || null,
      alergias: p.alergias?.trim() || null,
      etnia: (p.racaCor === 'INDIGENA' && p.etnia?.trim()) || null,
    };

    const requisicao = this.editandoId !== null
      ? this.pacienteService.atualizar(this.editandoId, paciente)
      : this.pacienteService.salvar(paciente);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null ? 'Paciente atualizado.' : 'Paciente cadastrado.');
        this.salvando = false;
        this.novoPacienteForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  // A lista traz só o que a tabela mostra: o cadastro completo vem agora
  editarPaciente(item: ItemPaciente): void {
    this.toast.limpar();
    this.abrindo?.unsubscribe();
    this.abrindo = this.pacienteService.buscarPorId(item.id).subscribe({
      next: (paciente) => this.preencher(paciente),
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private preencher(paciente: Paciente): void {
    this.editandoId = paciente.id!;
    this.campos = {};
    this.novoPaciente = {
      ...paciente,
      cpf: formatarCpf(paciente.cpf),
      cns: formatarCns(paciente.cns),
      nomeMae: paciente.nomeMae ?? '',
      telefone: formatarTelefone(paciente.telefone),
      endereco: paciente.endereco ?? '',
      alergias: paciente.alergias ?? '',
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  novoPacienteForm(): void {
    this.abrindo?.unsubscribe();
    this.editandoId = null;
    this.campos = {};
    this.novoPaciente = this.pacienteVazio();
  }

  inativarPaciente(paciente: ItemPaciente): void {
    this.toast.limpar();
    this.pacienteService.inativar(paciente.id).subscribe({
      next: () => {
        this.toast.sucesso(`${paciente.nome} inativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarPaciente(paciente: ItemPaciente): void {
    this.toast.limpar();
    this.pacienteService.buscarPorId(paciente.id).pipe(
      switchMap((completo) => this.pacienteService.atualizar(paciente.id, { ...completo, ativo: true })),
    ).subscribe({
      next: () => {
        this.toast.sucesso(`${paciente.nome} reativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private pacienteVazio(): Paciente {
    return {
      nome: '', cpf: '', cns: '', dataNascimento: '', nomeMae: '', telefone: '', endereco: '', alergias: '',
      sexo: null, racaCor: null, etnia: null, nacionalidade: 'BRASILEIRA', municipioId: null,
    };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
    if (alteradoPorOutro(e)) {
      this.carregar();
    }
  }
}
