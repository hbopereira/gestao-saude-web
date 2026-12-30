import { AtendimentoAnterior, Conduta } from '../../../model/atendimento';

const SAIDAS: Partial<Record<Conduta, string>> = { ALTA: 'Alta', TRANSFERENCIA: 'Transferência', EVASAO: 'Saiu sem alta', OBITO: 'Óbito' };

// Como terminou um atendimento já encerrado
export function situacaoAnterior({ status, conduta, destino }: AtendimentoAnterior): string {
  if (status === 'DESISTENCIA') {
    return 'Foi embora antes';
  }
  const saida = (conduta && SAIDAS[conduta]) || 'Encerrado';
  return conduta === 'TRANSFERENCIA' && destino ? `${saida} para ${destino}` : saida;
}
