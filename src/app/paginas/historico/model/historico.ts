// Uma linha do histórico de alterações
export interface ItemHistorico {
  id: number;
  alteradoEm: string;
  // Nulo quando foi o próprio sistema
  usuario: string | null;
  cadastro: string;
  registroId: number;
  // Nulo quando o registro não existe mais
  registro: string | null;
  acao: 'CRIOU' | 'ALTEROU';
  campo: string | null;
  // Os dois nulos quando o valor não pode ser mostrado
  anterior: string | null;
  novo: string | null;
}

export interface FiltroHistorico {
  cadastro: string;
  busca: string;
  usuarioId: number | null;
  inicio: string;
  fim: string;
}
