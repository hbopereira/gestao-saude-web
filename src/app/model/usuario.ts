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
  ativo?: boolean;
  trocarSenha?: boolean;
}
