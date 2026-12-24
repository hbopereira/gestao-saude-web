import { Component, signal } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import { TabelaCartoesDirective } from './tabela-cartoes.directive';

@Component({
  imports: [NgFor, NgIf, TabelaCartoesDirective],
  template: `<table appTabelaCartoes>
    <thead><tr><th>Nome</th><th *ngIf="admin">Perfil</th><th>Ações</th></tr></thead>
    <tbody>
      <tr *ngFor="let n of nomes()"><td>{{ n }}</td><td *ngIf="admin">x</td><td>Editar</td></tr>
      <tr><td [attr.colspan]="admin ? 2 : 1">Total</td><td>9</td></tr>
    </tbody>
  </table>`,
})
class TelaTeste {
  admin = true;
  nomes = signal<string[]>([]);
}

describe('TabelaCartoesDirective', () => {
  it('leva o título da coluna para as células, inclusive das linhas que chegam depois', () => {
    const fixture = TestBed.createComponent(TelaTeste);
    fixture.detectChanges();
    fixture.componentInstance.nomes.set(['Ana']);
    fixture.detectChanges();
    const titulos = [...fixture.nativeElement.querySelectorAll('td')].map((td: HTMLElement) => td.dataset['titulo']);
    expect(titulos).toEqual(['Nome', 'Perfil', 'Ações', undefined, 'Ações']);
  });
});
