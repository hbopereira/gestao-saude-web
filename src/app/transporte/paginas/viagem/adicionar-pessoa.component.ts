import { Component, ElementRef, HostListener, Injector, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { PessoaViagem, Viagem } from '../../model/transporte';
import { formatarPlaca, preenchido } from '../../../util/validacoes';
import { totalPessoas } from './lista-motorista';
import { ViagemService } from './viagem.service';

// Janela que inclui pessoas em uma viagem agendada; cada uma já fica gravada ao clicar em Adicionar
@Component({
  selector: 'app-adicionar-pessoa',
  imports: [DatePipe, FormsModule, NgFor, NgIf],
  templateUrl: './adicionar-pessoa.component.html',
})
export class AdicionarPessoaComponent implements OnInit {
  private viagemService = inject(ViagemService);
  private injector = inject(Injector);

  // Viagens agendadas do veículo; com mais de uma, a janela pergunta qual
  viagens = input.required<Viagem[]>();

  adicionada = output<{ viagem: Viagem; pessoas: PessoaViagem[] }>();
  fechada = output<void>();

  viagem!: Viagem;
  // Null enquanto os nomes não chegam: sem eles não dá para saber os lugares livres
  pessoas: PessoaViagem[] | null = null;
  nova = this.pessoaVazia('');
  salvando = false;
  mensagem = '';
  erro = '';
  formatarPlaca = formatarPlaca;

  private consulta?: Subscription;
  private campoNome = viewChild<ElementRef<HTMLInputElement>>('campoNome');

  ngOnInit(): void {
    this.escolher(this.viagens()[0]);
  }

  escolher(viagem: Viagem): void {
    this.consulta?.unsubscribe();
    this.viagem = viagem;
    this.pessoas = null;
    this.mensagem = '';
    this.erro = '';
    this.nova = this.pessoaVazia(viagem.destino);
    this.consulta = this.viagemService.listarPessoas(viagem.id).subscribe({
      next: (pessoas) => {
        this.pessoas = pessoas;
        this.prepararProxima();
      },
      error: (e: HttpErrorResponse) => (this.erro = this.textoErro(e)),
    });
  }

  // Já traz o destino da pessoa anterior, que costuma ser o mesmo
  private prepararProxima(): void {
    this.nova = this.pessoaVazia(this.pessoas?.at(-1)?.destino ?? this.viagem.destino);
    afterNextRender(() => this.campoNome()?.nativeElement.focus(), { injector: this.injector });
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
    const pessoa = { nome: n.nome.trim(), localPartida: n.localPartida.trim(), destino: n.destino.trim(), acompanhante: n.acompanhante };
    this.salvando = true;
    this.mensagem = '';
    this.erro = '';
    this.viagemService.adicionarPessoa(this.viagem.id, pessoa).subscribe({
      next: (viagem) => {
        this.viagem = viagem;
        this.pessoas = [...this.pessoas!, pessoa];
        this.mensagem = `${pessoa.nome} está na viagem.`;
        this.salvando = false;
        this.adicionada.emit({ viagem, pessoas: this.pessoas });
        this.prepararProxima();
      },
      error: (e: HttpErrorResponse) => {
        this.erro = this.textoErro(e);
        this.salvando = false;
      },
    });
  }

  @HostListener('document:keydown.escape')
  fechar(): void {
    if (!this.salvando) {
      this.fechada.emit();
    }
  }

  mesmaViagem = (a: Viagem, b: Viagem) => a?.id === b?.id;

  private pessoaVazia(destino: string): PessoaViagem {
    return { nome: '', localPartida: '', destino, acompanhante: false };
  }

  private textoErro(e: HttpErrorResponse): string {
    return e.error?.detail ?? 'Não foi possível acessar o servidor. Tente novamente.';
  }
}
