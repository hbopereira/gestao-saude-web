import { SituacaoAmbulancia } from '../model/atendimento';
import { horaOuDia, minutosDesde, textoMinutos } from './tempo';

export function textoAmbulancia(s: SituacaoAmbulancia): string {
  if (s.saiu) {
    return 'ambulância já saiu';
  }
  return s.agendada && s.saidaPrevista ? `ambulância marcada, sai ${horaOuDia(s.saidaPrevista)}`
    : `esperando o transporte, pedido há ${textoMinutos(minutosDesde(s.solicitadoEm))}`;
}
