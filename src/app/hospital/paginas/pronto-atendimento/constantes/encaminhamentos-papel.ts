import { Conduta } from '../../../model/atendimento';

// Encaminhamentos da ficha de papel, com os nomes que estão nela
export const ENCAMINHAMENTOS_PAPEL: { valor: Conduta; descricao: string; icone: string; ajuda: string }[] = [
  { valor: 'ALTA', descricao: 'Alta ou ambulatório', icone: 'bi-house-check', ajuda: 'Encerra o atendimento' },
  { valor: 'INTERNACAO', descricao: 'Internação', icone: 'bi-hospital', ajuda: 'O paciente vai para a lista de quem espera leito' },
  { valor: 'TRANSFERENCIA', descricao: 'Outro hospital', icone: 'bi-truck-front', ajuda: 'Com a ambulância do município, o paciente fica na lista até ela sair' },
  { valor: 'OBITO', descricao: 'Óbito', icone: 'bi-file-earmark-text', ajuda: 'Encerra o atendimento' },
];
