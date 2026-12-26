export type TipoVisita = 'ACOMPANHANTE' | 'VISITA';

// Um internado, só com o que a recepção precisa
export interface InternadoVisita {
  id: number;
  pacienteNome: string;
  nascimento: string;
  // Nulos enquanto espera leito
  setor: string | null;
  leito: string | null;
  aviso: string | null;
  // Quantos estão com ele agora
  acompanhantes: number;
  visitantes: number;
}

export interface Visita {
  id: number;
  tipo: TipoVisita;
  nome: string;
  documento: string;
  parentesco: string | null;
  pacienteNome: string;
  setor: string | null;
  leito: string | null;
  entradaEm: string;
  saidaEm: string | null;
}

export interface NovaVisita {
  internacaoId: number;
  tipo: TipoVisita;
  nome: string;
  documento: string;
  parentesco: string | null;
}

// Sem horário definido, a tela não avisa
export interface RegrasVisita {
  inicio: string | null;
  fim: string | null;
  visitantes: number;
}
