import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';

import { AuthService } from './auth.service';

// Exige login; com data.perfis na rota, exige também um dos perfis.
// Só esconde telas: quem realmente bloqueia o acesso é a API
export const authGuard: CanActivateFn = (rota: ActivatedRouteSnapshot, estado: RouterStateSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.logado) {
    return router.createUrlTree(['/login'], { queryParams: { retorno: estado.url } });
  }
  if (auth.usuario!.trocarSenha && !estado.url.startsWith('/trocar-senha')) {
    return router.createUrlTree(['/trocar-senha']);
  }
  if (auth.soMotorista && estado.url.startsWith('/inicio')) {
    return router.createUrlTree(['/minhas-viagens']);
  }
  const perfis: string[] | undefined = rota.data['perfis'];
  if (perfis && !auth.temPerfil(perfis)) {
    return router.createUrlTree(['/']);
  }
  return true;
};
