import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

import { AuthService } from '../../seguranca/auth.service';
import { SairSemSalvarService } from './sair-sem-salvar.service';

// Pergunta antes de trocar de tela com algo digitado e não salvo
export const sairSemSalvarGuard: CanDeactivateFn<unknown> = () => {
  const saida = inject(SairSemSalvarService);
  // A sessão acabou: não há mais como salvar, e a ficha de um paciente não pode ficar aberta
  if (!inject(AuthService).logado) {
    saida.responder(false);
    return true;
  }
  return saida.confirmar();
};
