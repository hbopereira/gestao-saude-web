export interface ErroLinha {
  linha: number;
  mensagem: string;
}

// O que vai acontecer se a planilha for importada
export interface ConferenciaImportacao {
  linhas: number;
  produtosNovos: number;
  produtosExistentes: number;
  lotes: number;
  // Lotes já cadastrados que ficarão com outro saldo
  saldosAlterados: number;
  vencidos: number;
  totalErros: number;
  // Só os primeiros
  erros: ErroLinha[];
}

export interface ResultadoImportacao {
  produtosNovos: number;
  lotes: number;
  inventarioId: number | null;
}
