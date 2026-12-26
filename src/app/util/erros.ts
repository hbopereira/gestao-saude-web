import { HttpErrorResponse } from '@angular/common/http';

// Mensagem de cada campo recusado pela API; a chave é o nome do campo no JSON
export type CamposComErro = Partial<Record<string, string>>;

const SEM_RESPOSTA = 'Não foi possível acessar o servidor. Tente novamente.';

// Usa a mensagem da API; sem ela, a API provavelmente está fora do ar
export function textoErro(e: HttpErrorResponse, semResposta = SEM_RESPOSTA): string {
  return e.error?.detail ?? semResposta;
}

// O cadastro mudou depois que a lista foi carregada: a tela precisa buscar os dados atuais
export function alteradoPorOutro(e: HttpErrorResponse): boolean {
  return e.error?.codigo === 'ALTERADO';
}

export function camposComErro(e: HttpErrorResponse): CamposComErro {
  return e.error?.campos ?? {};
}
