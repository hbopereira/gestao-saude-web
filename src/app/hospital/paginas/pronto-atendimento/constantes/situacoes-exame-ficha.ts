import { SituacaoExameFicha } from '../../../model/exame';

export const SITUACOES_EXAME_FICHA: { valor: SituacaoExameFicha; descricao: string }[] = [
  { valor: 'RESULTADO', descricao: 'Já tem o resultado' },
  { valor: 'ESPERANDO', descricao: 'Feito, esperando o resultado' },
  { valor: 'DEPOIS', descricao: 'Para fazer depois da alta' },
];
