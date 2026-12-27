import { somarMeses } from '../../../../templates/escolha-mes/escolha-mes.component';
import { hoje } from '../../../../util/validacoes';

// A AIH vale no mês da alta e nos três seguintes
export function enviarAte(alta: string): string {
  return somarMeses(alta.substring(0, 7), 3);
}

export function prazoAcabando(alta: string, mesAtual = hoje().substring(0, 7)): boolean {
  return enviarAte(alta) === mesAtual;
}

// 0303140151 -> 03.03.14.015-1
export function formatarProcedimento(codigo: string): string {
  return codigo.replace(/^(\d{2})(\d{2})(\d{2})(\d{3})(\d)$/, '$1.$2.$3.$4-$5');
}
