export interface UnidadeSaude {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  nome: string;
  cnes: string | null;
  tipo: string;
  endereco: string;
  ativo?: boolean;
}

export interface UnidadeSaudeResumo {
  id: number;
  nome: string;
}
