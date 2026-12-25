// Usuário logado, como a API devolve no login
export interface UsuarioLogado {
  id: number;
  nome: string;
  login: string;
  perfis: string[];
  trocarSenha: boolean;
}

// Cadastro de usuários (tela do admin)
export interface Usuario {
  id?: number;
  nome: string;
  login: string;
  senha?: string | null;
  perfis: string[];
  // CRM do médico, que sai na receita
  registroConselho?: string | null;
  // Cartão SUS e ocupação do profissional, para o faturamento
  cns?: string | null;
  cbo?: string | null;
  // Só do perfil MOTORISTA
  motoristaId?: number | null;
  ativo?: boolean;
  trocarSenha?: boolean;
}
