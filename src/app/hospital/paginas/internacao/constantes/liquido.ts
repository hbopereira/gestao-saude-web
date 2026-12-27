import { TipoLiquido } from '../model/liquido';

// Mesmos valores do enum TipoLiquido da API
export const TIPOS_LIQUIDO: { valor: TipoLiquido; descricao: string; entrada: boolean }[] = [
  { valor: 'BEBIDA', descricao: 'Bebida ou alimento líquido', entrada: true },
  { valor: 'SORO', descricao: 'Soro', entrada: true },
  { valor: 'MEDICACAO', descricao: 'Medicação diluída', entrada: true },
  { valor: 'SONDA', descricao: 'Dieta por sonda', entrada: true },
  { valor: 'SANGUE', descricao: 'Sangue', entrada: true },
  { valor: 'OUTRA_ENTRADA', descricao: 'Outra entrada', entrada: true },
  { valor: 'URINA', descricao: 'Urina', entrada: false },
  { valor: 'VOMITO', descricao: 'Vômito', entrada: false },
  { valor: 'FEZES', descricao: 'Fezes líquidas', entrada: false },
  { valor: 'DRENO', descricao: 'Dreno ou sonda aberta', entrada: false },
  { valor: 'OUTRA_SAIDA', descricao: 'Outra saída', entrada: false },
];

export function tipoLiquido(valor: TipoLiquido): { descricao: string; entrada: boolean } {
  return TIPOS_LIQUIDO.find((t) => t.valor === valor)!;
}
