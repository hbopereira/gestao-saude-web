import { Component, OnInit, inject } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription, switchMap } from 'rxjs';

import { ADMIN, FARMACIA, GRUPOS_PERFIS, MOTORISTA, PERFIS } from '../../constantes/perfis';
import { ItemUsuario, Usuario } from '../../model/usuario';
import { AuthService } from '../../seguranca/auth.service';
import { BuscaSelectComponent } from '../../templates/busca-select/busca-select.component';
import { MascaraDirective } from '../../diretivas/mascara/mascara.directive';
import { PaginacaoComponent } from '../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { ToastService } from '../../templates/toast/toast.service';
import { UnidadeSaudeResumo } from '../../farmacia/model/unidade-saude';
import { UnidadeSaudeService } from '../../farmacia/paginas/unidade-saude/unidade-saude.service';
import { MotoristaResumo } from '../../transporte/model/transporte';
import { MotoristaService } from '../../transporte/paginas/motorista/motorista.service';
import { ListaPaginada } from '../../util/lista-paginada';
import { nomeUnidade } from '../../util/unidade';
import { cnsValido, formatarCns, preenchido } from '../../util/validacoes';
import { SENHA_MAXIMO, SENHA_MINIMO } from '../trocar-senha/trocar-senha.component';
import { UsuarioService } from './usuario.service';
import { ErroCampoDirective } from '../../diretivas/erro-campo/erro-campo.directive';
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
  private unidadeSaudeService = inject(UnidadeSaudeService);
  auth = inject(AuthService);
  private toast = inject(ToastService);

  perfisDisponiveis = PERFIS;
  gruposPerfis = GRUPOS_PERFIS;

  usuarios = new ListaPaginada<ItemUsuario>((pagina, tamanho) =>
    this.usuarioService.listar(pagina, tamanho, this.busca), { aoFalhar: (erro) => this.toast.erro(erro) });
  private abrindo?: Subscription;
  novoUsuario: Usuario = this.usuarioVazio();
  editandoId: number | null = null;

  salvando = false;
  campos: CamposComErro = {};

  buscarMotoristas = (texto: string, pagina: number) => this.motoristaService.listarResumos(pagina, 20, texto, true);
  rotuloMotorista = (m: MotoristaResumo) => m.nome;
  // Para o campo mostrar o nome ao editar
  motoristaConhecido: MotoristaResumo | null = null;

  buscarUnidades = (texto: string, pagina: number) => this.unidadeSaudeService.listarResumos(pagina, 20, texto, true);
  rotuloUnidade = (u: UnidadeSaudeResumo) => nomeUnidade(u);
  unidadeConhecida: UnidadeSaudeResumo | null = null;

  busca = '';

  ngOnInit(): void {
    this.usuarios.carregar();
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
    if (!this.podeLimitarUnidade()) {
      this.novoUsuario.unidadeSaudeId = null;
    }
  }

  // O administrador cuida de todas
  podeLimitarUnidade(): boolean {
    return this.temPerfil(FARMACIA) && !this.temPerfil(ADMIN);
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
        this.usuarios.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.mostrarErro(e);
        this.campos = camposComErro(e);
        this.salvando = false;
      },
    });
  }

  // A lista traz só o que a tabela mostra: o cadastro completo vem agora
  editarUsuario(item: ItemUsuario): void {
    this.toast.limpar();
    this.abrindo?.unsubscribe();
    this.abrindo = this.usuarioService.buscarPorId(item.id).subscribe({
      next: (usuario) => this.preencher(usuario),
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  private preencher(usuario: Usuario): void {
    this.editandoId = usuario.id!;
    this.campos = {};
    this.novoUsuario = { ...usuario, perfis: [...usuario.perfis], senha: '', cns: formatarCns(usuario.cns), cbo: (usuario.cbo ?? '').replace(/^(\d{4})(\d{2})$/, '$1-$2') };
    this.carregarMotorista(usuario);
    this.carregarUnidade(usuario);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private carregarMotorista(usuario: Usuario): void {
    if (!usuario.motoristaId) {
      return;
    }
    // Sem o nome o campo ficaria vazio: só preenche junto com ele
    this.novoUsuario.motoristaId = null;
    this.motoristaService.buscarResumo(usuario.motoristaId).subscribe({
      next: (motorista) => {
        if (this.editandoId === usuario.id && this.temPerfil(MOTORISTA) && !this.novoUsuario.motoristaId) {
          this.motoristaConhecido = motorista;
          this.novoUsuario.motoristaId = motorista.id;
        }
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  // O id fica no cadastro mesmo sem o nome: perdê-lo daria acesso a todas as unidades
  private carregarUnidade(usuario: Usuario): void {
    this.unidadeConhecida = null;
    if (usuario.unidadeSaudeId) {
      this.unidadeSaudeService.buscarResumo(usuario.unidadeSaudeId).subscribe({
        next: (unidade) => (this.unidadeConhecida = unidade),
        error: (e: HttpErrorResponse) => this.mostrarErro(e),
      });
    }
  }

  novoUsuarioForm(): void {
    this.abrindo?.unsubscribe();
    this.editandoId = null;
    this.campos = {};
    this.novoUsuario = this.usuarioVazio();
  }

  inativarUsuario(usuario: ItemUsuario): void {
    this.toast.limpar();
    this.usuarioService.inativar(usuario.id).subscribe({
      next: () => {
        this.toast.sucesso(`${usuario.nome} inativado. As sessões abertas dele foram encerradas.`);
        this.usuarios.carregar();
      },
      error: (e: HttpErrorResponse) => this.mostrarErro(e),
    });
  }

  reativarUsuario(usuario: ItemUsuario): void {
    this.toast.limpar();
    this.usuarioService.buscarPorId(usuario.id).pipe(
      switchMap((completo) => this.usuarioService.atualizar(usuario.id, { ...completo, ativo: true, senha: null })),
    ).subscribe({
      next: () => {
        this.toast.sucesso(`${usuario.nome} reativado.`);
        this.usuarios.carregar();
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
      this.usuarios.carregar();
    }
  }
}
