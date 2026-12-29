export interface UnidadeSaude {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  nome: string;
  cnes: string | null;
  tipo: string;
  endereco: string;
  ativo?: boolean;
  // Só da farmácia satélite: a unidade em que ela fica
  principalId?: number | null;
  principalNome?: string | null;
}

export interface UnidadeSaudeResumo {
  id: number;
  nome: string;
  principalNome?: string | null;
}

export interface FiltroUnidade {
  // Falso tira as farmácias satélites da lista
  satelites?: boolean;
  // Só esta unidade e as satélites dela
  daUnidade?: number;
}
