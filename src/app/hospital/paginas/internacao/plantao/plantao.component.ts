import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

import { ADMIN, ENFERMAGEM } from '../../../../constantes/perfis';
import { AuthService } from '../../../../seguranca/auth.service';
import { PaginacaoComponent } from '../../../../templates/paginacao/paginacao.component';
import { TabelaCartoesDirective } from '../../../../diretivas/tabela-cartoes/tabela-cartoes.directive';
import { avisarAoSair } from '../../../../templates/sair-sem-salvar/sair-sem-salvar.service';
import { ToastService } from '../../../../templates/toast/toast.service';
import { textoErro } from '../../../../util/erros';
import { Plantao, ResumoPlantao } from '../../../model/internacao';
import { ListaPaginada } from '../../../../util/lista-paginada';
import { textoMudou } from '../../../../util/validacoes';
import { horaOuDia } from '../../../util/tempo';
import { InternacaoService } from '../internacao.service';

// O resumo dos internados para quem entra. Depois de passado, fica gravado como estava
@Component({
  selector: 'app-plantao',
  imports: [DatePipe, FormsModule, NgFor, NgIf, PaginacaoComponent, TabelaCartoesDirective],
  templateUrl: './plantao.component.html',
})
export class PlantaoComponent implements OnInit {
  private internacaoService = inject(InternacaoService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  ehEnfermagem = this.auth.temPerfil([ADMIN, ENFERMAGEM]);

  resumo: ResumoPlantao | null = null;
  // Aberto pela lista dos anteriores
  anterior = false;
  recado = '';
  carregando = false;
  salvando = false;

  anteriores = new ListaPaginada<Plantao>((p, t) => this.internacaoService.plantoes(p, t), 10);
  horaOuDia = horaOuDia;
  linhas = (texto: string | null) => texto?.split('\n') ?? [];

  constructor() {
    avisarAoSair(() => this.podePassar() && textoMudou(this.recado, this.resumo?.plantao.recado));
  }

  ngOnInit(): void {
    this.abrirAtual();
    this.anteriores.carregar();
  }

  abrirAtual(): void {
    this.anterior = false;
    this.abrir(this.internacaoService.plantaoAtual(), true);
  }

  ver(plantao: Plantao): void {
    this.anterior = true;
    this.abrir(this.internacaoService.plantao(plantao.id!), false);
    window.scrollTo({ top: 0 });
  }

  private abrir(busca: Observable<ResumoPlantao>, comRecado: boolean): void {
    this.carregando = true;
    busca.subscribe({
      next: (resumo) => {
        this.resumo = resumo;
        if (comRecado) {
          this.recado = resumo.plantao.recado ?? '';
        }
        this.carregando = false;
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.carregando = false;
      },
    });
  }

  podePassar(): boolean {
    return this.ehEnfermagem && !this.anterior && !this.resumo?.plantao.recebidoEm;
  }

  podeReceber(): boolean {
    const p = this.resumo?.plantao;
    return this.ehEnfermagem && !!p?.id && !p.recebidoEm && p.passadoPorId !== this.auth.usuario?.id;
  }

  passar(): void {
    this.executar(this.internacaoService.passarPlantao(this.recado.trim()), 'Plantão passado. Falta alguém da outra equipe receber.');
  }

  receber(): void {
    this.executar(this.internacaoService.receberPlantao(this.resumo!.plantao.id!), 'Plantão recebido em seu nome.');
  }

  imprimir(): void {
    window.print();
  }

  private executar(acao: Observable<void>, mensagem: string): void {
    this.salvando = true;
    this.toast.limpar();
    acao.subscribe({
      next: () => {
        this.toast.sucesso(mensagem);
        this.salvando = false;
        this.abrirAtual();
        this.anteriores.carregar();
      },
      error: (e: HttpErrorResponse) => {
        this.toast.erro(textoErro(e));
        this.salvando = false;
      },
    });
  }
}
