import { Component, Injector, OnInit, afterNextRender, inject, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { JanelaComponent } from '../../../../../templates/janela/janela.component';
import { PessoaViagem, Viagem } from '../../../../model/transporte';
import { ToastService } from '../../../../../templates/toast/toast.service';
import { formatarPlaca, preenchido } from '../../../../../util/validacoes';
import { totalPessoas } from '../../../viagem/util/lista-motorista';
import { NomePassageiroComponent } from '../nome-passageiro/nome-passageiro.component';
import { ViagemService } from '../../../viagem/viagem.service';
import { textoErro } from '../../../../../util/erros';

// Janela que inclui pessoas em uma viagem agendada; cada uma já fica gravada ao clicar em Adicionar
@Component({
  selector: 'app-adicionar-pessoa',
  imports: [DatePipe, FormsModule, JanelaComponent, NgFor, NgIf, NomePassageiroComponent],
  templateUrl: './adicionar-pessoa.component.html',
})
export class AdicionarPessoaComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private injector = inject(Injector);
  private toast = inject(ToastService);

  // Como estava ao abrir a janela; depois vale a que a API devolve
  inicial = input.required<Viagem>({ alias: 'viagem' });

  adicionada = output<{ viagem: Viagem; pessoas: PessoaViagem[] }>();
  fechada = output<void>();

  viagem!: Viagem;
  // Null enquanto os nomes não chegam: sem eles não dá para saber os lugares livres
  pessoas: PessoaViagem[] | null = null;
  nova = this.pessoaVazia('');
  salvando = false;
  erro = '';
  formatarPlaca = formatarPlaca;

  ngOnInit(): void {
    this.viagem = this.inicial();
    this.nova = this.pessoaVazia(this.viagem.destino);
    this.viagemService.listarPessoas(this.viagem.id).subscribe({
      next: (pessoas) => {
        this.pessoas = pessoas;
        this.prepararProxima();
      },
      error: (e: HttpErrorResponse) => (this.erro = textoErro(e)),
    });
  }

  // Já traz o destino da pessoa anterior, que costuma ser o mesmo
  private prepararProxima(): void {
    this.nova = this.pessoaVazia(this.pessoas?.at(-1)?.destino ?? this.viagem.destino);
    afterNextRender(() => document.getElementById('nomePessoa')?.focus(), { injector: this.injector });
  }

  // Quem tem nome ocupa primeiro os lugares reservados sem nome
  totalCom(pessoas: PessoaViagem[]): number {
    return Math.max(this.viagem.passageiros, totalPessoas(pessoas));
  }

  lotado(): boolean {
    return !!this.pessoas && this.totalCom([...this.pessoas, this.nova]) > this.viagem.veiculo.capacidade!;
  }

  valido(): boolean {
    const n = this.nova;
    return !!this.pessoas && !this.salvando && !this.lotado()
      && preenchido(n.nome) && preenchido(n.localPartida) && preenchido(n.destino);
  }

  adicionar(): void {
    if (!this.valido()) {
      return;
    }
    const n = this.nova;
    const pessoa = { nome: n.nome.trim(), localPartida: n.localPartida.trim(), destino: n.destino.trim(), acompanhante: n.acompanhante,
      pacienteId: n.pacienteId };
    this.salvando = true;
    this.toast.limpar();
    this.erro = '';
    this.viagemService.adicionarPessoa(this.viagem.id, pessoa).subscribe({
      next: (viagem) => {
        this.viagem = viagem;
        this.pessoas = [...this.pessoas!, pessoa];
        this.toast.sucesso(`${pessoa.nome} está na viagem.`);
        this.salvando = false;
        this.adicionada.emit({ viagem, pessoas: this.pessoas });
        this.prepararProxima();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = textoErro(e);
        this.salvando = false;
      },
    });
  }

  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }

  private pessoaVazia(destino: string): PessoaViagem {
    return { nome: '', localPartida: '', destino, acompanhante: false };
  }
}
