import { hoje, preenchido } from '../../util/validacoes';
import { Alta } from '../model/alta';
import { Consulta, Obito, Transferencia } from '../model/atendimento';

export function altaValida(a: Alta): boolean {
  return a.volta === 'NAO' || (!!a.volta && a.ate >= hoje() && (a.volta !== 'POSTO' || !!a.unidadeSaudeId));
}

export function transferenciaValida(t: Transferencia): boolean {
  return preenchido(t.destino) && (t.externa || t.urgente || !!t.previstaPara);
}

export function novaTransferencia(destino = ''): Transferencia {
  return { destino, externa: false, urgente: true, previstaPara: null, maca: false, oxigenio: false, enfermagem: false, acompanhante: false };
}

export function novaAlta(): Alta {
  return { receita: [], volta: null, unidadeSaudeId: null, ate: '', recado: '' };
}

export function novoObito(): Obito {
  return { em: '', declaracao: '' };
}

// O que a API recebe, da consulta ou da saída de quem está internado: cada parte só vai com o próximo passo dela
export function corpoConsulta({ alta, obito, ...consulta }: Consulta): object {
  const comAlta = consulta.conduta === 'ALTA';
  const comObito = consulta.conduta === 'OBITO';
  return {
    ...consulta,
    medicacoes: consulta.conduta === 'MEDICACAO' ? consulta.medicacoes.map(({ produtoId, dose, via }) => ({ produtoId, dose, via })) : null,
    transferencia: consulta.conduta === 'TRANSFERENCIA' ? consulta.transferencia : null,
    receita: comAlta ? alta.receita : null,
    retorno: comAlta && alta.volta && alta.volta !== 'NAO' ? {
      local: alta.volta, unidadeSaudeId: alta.volta === 'POSTO' ? alta.unidadeSaudeId : null, ate: alta.ate, recado: alta.recado.trim() || null,
    } : null,
    obitoEm: comObito ? obito.em : null,
    declaracaoObito: comObito ? obito.declaracao.trim() || null : null,
  };
}
