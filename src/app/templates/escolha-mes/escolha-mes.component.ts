import { Component, model } from '@angular/core';

import { hoje } from '../../util/validacoes';

// Mês no formato da API (aaaa-mm), com botões para o anterior e o próximo. Não passa do mês atual
@Component({
  selector: 'app-escolha-mes',
  templateUrl: './escolha-mes.component.html',
})
export class EscolhaMesComponent {
  mes = model.required<string>();

  atual = hoje().substring(0, 7);

  get nome(): string {
    const nome = nomeDoMes(this.mes());
    return nome[0].toUpperCase() + nome.substring(1);
  }

  mudar(quantos: number): void {
    this.mes.set(somarMeses(this.mes(), quantos));
  }
}

export function somarMeses(mes: string, quantos: number): string {
  const [ano, numero] = mes.split('-').map(Number);
  const total = ano * 12 + numero - 1 + quantos;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

// 2026-12 -> dezembro de 2026
export function nomeDoMes(mes: string): string {
  const [ano, numero] = mes.split('-').map(Number);
  return new Date(ano, numero - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}
