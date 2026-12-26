import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { GRUPOS_PERFIS, MOTORISTA, PERFIS } from '../../constantes/perfis';
import { Usuario } from '../../model/usuario';
import { AuthService } from '../../seguranca/auth.service';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { MascaraDirective } from '../../templates/mascara/mascara.directive';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../templates/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../templates/toast/toast.service';
import { Motorista } from '../../transporte/model/transporte';
import { MotoristaService } from '../../transporte/paginas/motorista/motorista.service';
import { cnsValido, formatarCns, preenchido } from '../../util/validacoes';
import { SENHA_MAXIMO, SENHA_MINIMO } from '../trocar-senha/trocar-senha.component';
import { UsuarioService } from './usuario.service';
import { ErroCampoDirective } from '../../templates/erro-campo/erro-campo.directive';
import { CamposComErro, alteradoPorOutro, camposComErro, textoErro } from '../../util/erros';

@Component({
  selector: 'app-usuario',
  imports: [BuscaSelectComponent, ErroCampoDirective, FormsModule, MascaraDirective, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './usuario.component.html',
  styleUrl: './usuario.component.css',
})
export class UsuarioComponent implements OnInit {
  private usuarioService = inject(UsuarioService);
  private motoristaService = inject(MotoristaService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  perfisDisponiveis = PERFIS;
  gruposPerfis = GRUPOS_PERFIS;

  usuarios: Usuario[] = [];
  novoUsuario: Usuario = this.usuarioVazio();
  editandoId: number | null = null;

  pagina = 0;
  tamanho = 20;
  totalPaginas = 0;
  totalRegistros = 0;

  carregando = false;
  salvando = false;
  campos: CamposComErro = {};

  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listar(pagina, 20, texto, true);
  rotuloMotorista = (m: Motorista) => m.nome;
  // Para o campo mostrar o nome ao editar
  motoristaConhecido: Motorista | null = null;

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
    this.usuarioService.listar(this.pagina, this.tamanho, this.busca).subscribe({
      next: (resposta) => {
        this.usuarios = resposta.content;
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

  temPerfil(perfil: string): boolean {
    return this.novoUsuario.perfis.includes(perfil);
  }

  alternarPerfil(perfil: string, marcado: boolean): void {
    const outros = this.novoUsuario.perfis.filter((p) => p !== perfil);
    this.novoUsuario.perfis = marcado ? [...outros, perfil] : outros;
    if (perfil === MOTORISTA) {
      this.novoUsuario.motoristaId = null;
    }
  }

  loginValido(): boolean {
    return /^[a-z0-9._-]+$/.test(this.novoUsuario.login.trim().toLowerCase());
  }

  // Na criação a senha é obrigatória; na edição, em branco mantém a atual
  senhaValida(): boolean {
    const senha = this.novoUsuario.senha ?? '';
    if (!senha && this.editandoId !== null) {
      return true;
    }
    return senha.length >= SENHA_MINIMO && senha.length <= SENHA_MAXIMO;
  }

  cnsComErro(): boolean {
    return preenchido(this.novoUsuario.cns) && !cnsValido(this.novoUsuario.cns!);
  }

  formValido(): boolean {
    return preenchido(this.novoUsuario.nome) && this.loginValido() && this.novoUsuario.perfis.length > 0
      && this.senhaValida() && !this.cnsComErro() && (!this.temPerfil(MOTORISTA) || !!this.novoUsuario.motoristaId);
  }

  salvarUsuario(): void {
    if (!this.formValido()) {
      return;
    }
    this.salvando = true;
    this.campos = {};
    this.toast.limpar();

    const usuario: Usuario = { ...this.novoUsuario, senha: this.novoUsuario.senha || null };
    const requisicao = this.editandoId !== null
      ? this.usuarioService.atualizar(this.editandoId, usuario)
      : this.usuarioService.salvar(usuario);

    requisicao.subscribe({
      next: () => {
        this.toast.sucesso(this.editandoId !== null
          ? (usuario.senha ? 'Usuário atualizado. A nova senha é provisória e as sessões dele foram encerradas.' : 'Usuário atualizado.')
          : 'Usuário cadastrado. Passe a senha provisória a ele: será pedida a troca no primeiro acesso.');
        this.salvando = false;
        this.novoUsuarioForm();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  editarUsuario(usuario: Usuario): void {
    this.toast.limpar();
    this.editandoId = usuario.id!;
    this.campos = {};
    this.novoUsuario = { ...usuario, perfis: [...usuario.perfis], senha: '', cns: formatarCns(usuario.cns), cbo: (usuario.cbo ?? '').replace(/^(\d{4})(\d{2})$/, '$1-$2') };
    this.carregarMotorista(usuario);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private carregarMotorista(usuario: Usuario): void {
    if (!usuario.motoristaId) {
      return;
    }
    // Sem o nome o campo ficaria vazio: só preenche junto com ele
    this.novoUsuario.motoristaId = null;
    this.motoristaService.buscarPorId(usuario.motoristaId).subscribe({
      next: (motorista) => {
        if (this.editandoId === usuario.id && this.temPerfil(MOTORISTA) && !this.novoUsuario.motoristaId) {
          this.motoristaConhecido = motorista;
          this.novoUsuario.motoristaId = motorista.id;
        }
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  novoUsuarioForm(): void {
    this.editandoId = null;
    this.campos = {};
    this.novoUsuario = this.usuarioVazio();
  }

  inativarUsuario(usuario: Usuario): void {
    this.toast.limpar();
    this.usuarioService.inativar(usuario.id!).subscribe({
      next: () => {
        this.toast.sucesso(`${usuario.nome} inativado. As sessões abertas dele foram encerradas.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarUsuario(usuario: Usuario): void {
    this.toast.limpar();
    this.usuarioService.atualizar(usuario.id!, { ...usuario, ativo: true, senha: null }).subscribe({
      next: () => {
        this.toast.sucesso(`${usuario.nome} reativado.`);
        this.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  descricaoPerfis(perfis: string[]): string {
    return perfis.map((p) => this.perfisDisponiveis.find((d) => d.valor === p)?.descricao ?? p).join(', ');
  }

  private usuarioVazio(): Usuario {
    return { nome: '', login: '', senha: '', perfis: [] };
  }

  private mostrarErro(e: HttpErrorResponse): void {
    this.toast.erro(textoErro(e));
    if (alteradoPorOutro(e)) {
      this.carregar();
    }
  }
}
