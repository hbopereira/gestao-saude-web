// Mesmos valores do enum ListaControle da API (Portaria 344/98)
export const LISTAS_CONTROLE = [
  { valor: 'A1', descricao: 'A1 - Entorpecentes' },
  { valor: 'A2', descricao: 'A2 - Entorpecentes em concentrações especiais' },
  { valor: 'A3', descricao: 'A3 - Psicotrópicos' },
  { valor: 'B1', descricao: 'B1 - Psicotrópicos' },
  { valor: 'B2', descricao: 'B2 - Psicotrópicos anorexígenos' },
  { valor: 'C1', descricao: 'C1 - Outras substâncias de controle especial' },
  { valor: 'C2', descricao: 'C2 - Retinoides de uso sistêmico' },
  { valor: 'C5', descricao: 'C5 - Anabolizantes' },
];

// Mesmos valores do enum PrazoReceita da API: medicamentos com prazo diferente do da lista
export const PRAZOS_RECEITA = [
  { valor: 'ANTICONVULSIVANTE', lista: 'C1', padrao: 'Até 60 dias', descricao: 'Até 6 meses: anticonvulsivante ou antiparkinsoniano' },
  { valor: 'SIBUTRAMINA', lista: 'B2', padrao: 'Até 30 dias', descricao: 'Até 60 dias: sibutramina' },
];
