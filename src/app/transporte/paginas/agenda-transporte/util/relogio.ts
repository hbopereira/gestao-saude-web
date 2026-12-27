import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

const MEIO_MINUTO = 30_000;

// Repete a ação enquanto a tela estiver aberta, para o que depende da hora mudar sozinho.
// Deve ser chamada na criação do componente
export function acompanharHora(acao: () => void): void {
  interval(MEIO_MINUTO).pipe(takeUntilDestroyed()).subscribe(acao);
}
