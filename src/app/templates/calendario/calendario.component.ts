import { Component, computed, input, output } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';

import { hoje } from '../../util/validacoes';

// Dias no formato aaaa-mm-dd; o evento aparece em todos os dias de inicio a fim
export interface EventoCalendario {
  id: number;
  inicio: string;
  fim: string;
  texto: string;
  classe: string;
}

// Meio-dia, para a mudança de horário não trocar o dia
export function somarDias(dia: string, dias: number): string {
  const data = new Date(`${dia}T12:00:00`);
  data.setDate(data.getDate() + dias);
  return data.toLocaleDateString('sv-SE');
}

export function primeiroDoMes(dia: string): string {
  return `${dia.substring(0, 7)}-01`;
}

// Semanas completas, de domingo a sábado, que mostram o mês do dia informado
export function semanasDoMes(dia: string): string[][] {
  const primeiro = primeiroDoMes(dia);
  let atual = somarDias(primeiro, -new Date(`${primeiro}T12:00:00`).getDay());
  const semanas: string[][] = [];
  do {
    const inicio = atual;
    semanas.push(Array.from({ length: 7 }, (_, i) => somarDias(inicio, i)));
    atual = somarDias(atual, 7);
  } while (atual.substring(0, 7) === primeiro.substring(0, 7));
  return semanas;
}

// Calendário mensal. A tela guarda o dia escolhido e carrega os eventos
@Component({
  selector: 'app-calendario',
  imports: [DatePipe, NgFor, NgIf],
  templateUrl: './calendario.component.html',
  styleUrl: './calendario.component.css',
})
export class CalendarioComponent {
  // O mês mostrado é o do dia escolhido
  dia = input.required<string>();
  eventos = input<EventoCalendario[]>([]);
  descricao = input('eventos');

  escolher = output<string>();

  hoje = hoje();
  nomesDias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  // Acima disso, o dia mostra "+ 2 mais"
  maximo = 3;

  semanas = computed(() => semanasDoMes(this.dia()).map((semana) => semana.map((dia) => ({
    dia,
    numero: Number(dia.substring(8)),
    outroMes: dia.substring(0, 7) !== this.dia().substring(0, 7),
    eventos: this.eventos().filter((e) => e.inicio <= dia && e.fim >= dia),
  }))));

  // Reaproveita as células, para o dia clicado não perder o foco do teclado
  porPosicao = (posicao: number) => posicao;

  // Vai para hoje, se for o mês atual, ou para o dia 1º
  mudarMes(sentido: 1 | -1): void {
    const primeiro = primeiroDoMes(this.dia());
    const destino = primeiroDoMes(somarDias(primeiro, sentido === 1 ? 31 : -1));
    this.escolher.emit(destino === primeiroDoMes(this.hoje) ? this.hoje : destino);
  }
}
