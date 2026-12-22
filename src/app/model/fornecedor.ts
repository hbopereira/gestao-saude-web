export interface Fornecedor {
  id?: number;
  razaoSocial: string;
  nomeFantasia: string | null;
  cnpj: string;
  telefone: string | null;
  email: string | null;
  ativo?: boolean;
}
