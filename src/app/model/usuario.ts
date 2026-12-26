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
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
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

// Linha da lista de usuários. O resto do cadastro só vem ao abrir
export interface ItemUsuario {
  id: number;
  nome: string;
  login: string;
  perfis: string[];
  ativo: boolean;
  trocarSenha: boolean;
}
