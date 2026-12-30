import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, fromEvent, startWith, switchMap, timer } from 'rxjs';

// Repete a busca enquanto a tela estiver aberta. Com a aba do navegador escondida não consulta a API;
// ao voltar, busca na hora se já passou da vez. A primeira busca é de quem chama
export function atualizarSempre(intervalo: number, destroyRef: DestroyRef, buscar: () => void): void {
  let ultima = Date.now();
  fromEvent(document, 'visibilitychange').pipe(
    startWith(null),
    switchMap(() => document.hidden ? EMPTY : timer(Math.max(0, ultima + intervalo - Date.now()), intervalo)),
    takeUntilDestroyed(destroyRef),
  ).subscribe(() => {
    ultima = Date.now();
    buscar();
  });
}
