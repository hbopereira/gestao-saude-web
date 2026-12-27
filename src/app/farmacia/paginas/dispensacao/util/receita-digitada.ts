export interface ReceitaDigitada {
  dataReceita: string;
  numeroReceita: string;
  prescritor: string;
  registroPrescritor: string;
  compradorNome: string;
  compradorDocumento: string;
  justificativa: string;
}

export function receitaVazia(): ReceitaDigitada {
  return {
    dataReceita: '', numeroReceita: '', prescritor: '', registroPrescritor: '',
    compradorNome: '', compradorDocumento: '', justificativa: '',
  };
}
