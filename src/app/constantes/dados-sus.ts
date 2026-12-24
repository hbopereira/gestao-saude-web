import { RacaCor } from '../model/paciente';

export function racas(): { valor: RacaCor; descricao: string }[] {
  return [
    { valor: 'BRANCA', descricao: 'Branca' },
    { valor: 'PRETA', descricao: 'Preta' },
    { valor: 'PARDA', descricao: 'Parda' },
    { valor: 'AMARELA', descricao: 'Amarela' },
    { valor: 'INDIGENA', descricao: 'Indígena' },
  ];
}
