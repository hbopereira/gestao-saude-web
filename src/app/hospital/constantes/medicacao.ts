import { StatusMedicacao, ViaMedicacao } from '../model/medicacao';

export const VIAS: { valor: ViaMedicacao; descricao: string }[] = [
  { valor: 'INTRAVENOSA', descricao: 'Na veia' },
  { valor: 'INTRAMUSCULAR', descricao: 'No músculo' },
  { valor: 'ORAL', descricao: 'Pela boca' },
  { valor: 'SUBCUTANEA', descricao: 'Embaixo da pele' },
  { valor: 'INALATORIA', descricao: 'Inalação' },
  { valor: 'OUTRA', descricao: 'Outra' },
];

export const STATUS_MEDICACAO: { valor: StatusMedicacao; descricao: string; classe: string }[] = [
  { valor: 'PENDENTE', descricao: 'A aplicar', classe: 'text-bg-warning' },
  { valor: 'APLICADA', descricao: 'Aplicada', classe: 'text-bg-success' },
  { valor: 'NAO_APLICADA', descricao: 'Não aplicada', classe: 'text-bg-secondary' },
  { valor: 'SUSPENSA', descricao: 'Suspensa', classe: 'text-bg-secondary' },
  { valor: 'DESFEITA', descricao: 'Aplicação desfeita', classe: 'text-bg-secondary' },
];

export function descricaoVia(via: ViaMedicacao): string {
  return VIAS.find((v) => v.valor === via)?.descricao ?? via;
}
