import { Conduta, Risco } from '../model/atendimento';

// Da mais grave para a menos grave. O nome da cor sempre aparece escrito, para quem não distingue as cores
export const RISCOS: { valor: Risco; descricao: string; cor: string }[] = [
  { valor: 'VERMELHO', descricao: 'Vermelho', cor: '#d6313c' },
  { valor: 'LARANJA', descricao: 'Laranja', cor: '#f07c1f' },
  { valor: 'AMARELO', descricao: 'Amarelo', cor: '#f2c200' },
  { valor: 'VERDE', descricao: 'Verde', cor: '#2f9e54' },
  { valor: 'AZUL', descricao: 'Azul', cor: '#257de0' },
];

export const CONDUTAS: { valor: Conduta; descricao: string; icone: string; ajuda: string }[] = [
  { valor: 'ALTA', descricao: 'Alta', icone: 'bi-house-check', ajuda: 'Encerra o atendimento' },
  { valor: 'MEDICACAO', descricao: 'Medicar aqui', icone: 'bi-capsule', ajuda: 'A enfermagem recebe a lista; o paciente fica em observação' },
  { valor: 'OBSERVACAO', descricao: 'Observação', icone: 'bi-hourglass-split', ajuda: 'Continua no hospital, em observação' },
  { valor: 'TRANSFERENCIA', descricao: 'Transferir', icone: 'bi-truck-front', ajuda: 'O paciente fica na lista até a ambulância sair' },
  { valor: 'INTERNACAO', descricao: 'Internar', icone: 'bi-hospital', ajuda: 'A enfermagem escolhe o leito; a prescrição continua na ficha do internado' },
  { valor: 'OBITO', descricao: 'Óbito', icone: 'bi-file-earmark-text', ajuda: 'Encerra o atendimento' },
];

export const SITUACOES: Record<string, string> = {
  AGUARDANDO_CLASSIFICACAO: 'Esperando classificação',
  AGUARDANDO_MEDICO: 'Esperando médico',
  EM_ATENDIMENTO: 'Em atendimento',
  EM_OBSERVACAO: 'Em observação',
  AGUARDANDO_AMBULANCIA: 'Esperando ambulância',
};
