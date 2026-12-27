import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, of } from 'rxjs';

// Sabe se há algo digitado e não salvo na tela aberta e pergunta antes de perder
@Injectable({ providedIn: 'root' })
export class SairSemSalvarService {
  // A janela da pergunta está aberta
  perguntando = signal(false);

  private formularios = new Set<() => boolean>();
  private resposta?: Subject<boolean>;

  constructor() {
    // Fechar a aba ou recarregar a página: a pergunta é a do próprio navegador
    window.addEventListener('beforeunload', (evento) => {
      if (this.temAlteracao()) {
        evento.preventDefault();
      }
    });
  }

  acompanhar(mudou: () => boolean): () => void {
    this.formularios.add(mudou);
    return () => this.formularios.delete(mudou);
  }

  temAlteracao(): boolean {
    return [...this.formularios].some((mudou) => mudou());
  }

  // true quando pode sair; responde na hora se não há nada para perder
  confirmar(): Observable<boolean> {
    // Pediu para sair de novo com a pergunta aberta: vale o último pedido
    this.responder(false);
    if (!this.temAlteracao()) {
      return of(true);
    }
    this.resposta = new Subject<boolean>();
    this.perguntando.set(true);
    return this.resposta;
  }

  responder(sair: boolean): void {
    const resposta = this.resposta;
    this.resposta = undefined;
    this.perguntando.set(false);
    resposta?.next(sair);
    resposta?.complete();
  }
}

// Avisa antes de sair da tela quando `mudou` responder true. Chamar no construtor do componente que tem
// o formulário; a rota da tela precisa de canDeactivate: [sairSemSalvarGuard]
export function avisarAoSair(mudou: () => boolean): void {
  inject(DestroyRef).onDestroy(inject(SairSemSalvarService).acompanhar(mudou));
}
