import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

// Endpoints que não levam o access token nem disparam renovação
const SEM_TOKEN = ['/auth/login', '/auth/refresh', '/auth/logout', '/tv/chamadas'];

const OCUPADO = 'O sistema está ocupado ou fora do ar. Tente novamente em instantes.';

export const authInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const auth = inject(AuthService);
  if (SEM_TOKEN.some((caminho) => requisicao.url.endsWith(caminho))) {
    return proximo(requisicao);
  }

  const comToken = (req: HttpRequest<unknown>) =>
    auth.accessToken ? req.clone({ setHeaders: { Authorization: `Bearer ${auth.accessToken}` } }) : req;

  return proximo(comToken(requisicao)).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status === 403) {
        return throwError(() => comMensagem(erro, 'Você não tem permissão para esta ação.'));
      }
      // O corpo só não traz a mensagem se a resposta veio do servidor da hospedagem ou se era um arquivo
      if (erro.status >= 502 && erro.status <= 504 && !erro.error?.detail) {
        return throwError(() => comMensagem(erro, OCUPADO));
      }
      if (erro.status !== 401) {
        return throwError(() => erro);
      }
      // Access token vencido: renova uma vez e repete a requisição
      return auth.renovar().pipe(
        switchMap((renovou) => {
          // API ocupada: mantém a pessoa na tela, com o que ela digitou
          if (!renovou && !auth.sessaoRecusada) {
            return throwError(() => comMensagem(erro, OCUPADO));
          }
          if (!renovou) {
            auth.encerrar('expirada');
            return throwError(() => comMensagem(erro, 'Sua sessão foi encerrada. Entre novamente.'));
          }
          return proximo(comToken(requisicao));
        }),
      );
    }),
  );
};

// As telas mostram error.detail; 401 e 403 do Spring Security vêm sem corpo
function comMensagem(erro: HttpErrorResponse, detail: string): HttpErrorResponse {
  return new HttpErrorResponse({
    error: { detail },
    headers: erro.headers,
    status: erro.status,
    statusText: erro.statusText,
    url: erro.url ?? undefined,
  });
}
