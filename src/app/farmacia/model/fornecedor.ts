export interface Fornecedor {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  razaoSocial: string;
  nomeFantasia: string | null;
  cnpj: string;
  telefone: string | null;
  email: string | null;
  ativo?: boolean;
}
