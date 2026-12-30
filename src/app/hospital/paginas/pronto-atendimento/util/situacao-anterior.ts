import { AtendimentoPassado, Conduta } from '../../../model/atendimento';

const SAIDAS: Partial<Record<Conduta, string>> = { ALTA: 'Alta', TRANSFERENCIA: 'Transferência', EVASAO: 'Saiu sem alta', OBITO: 'Óbito' };

// Como terminou um atendimento. A ficha de papel aparece logo que é digitada, com o paciente ainda internado ou à espera
export function situacaoAnterior({ status, conduta, destino }: AtendimentoPassado): string {
  if (status === 'DESISTENCIA') {
    return 'Foi embora antes';
  }
  if (status === 'INTERNADO') {
    return 'Internado';
  }
  if (status === 'AGUARDANDO_AMBULANCIA') {
    return 'Esperando ambulância';
  }
  const saida = (conduta && SAIDAS[conduta]) || 'Encerrado';
  return conduta === 'TRANSFERENCIA' && destino ? `${saida} para ${destino}` : saida;
}
