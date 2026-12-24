import { Paciente } from '../../model/paciente';
import { SaidaEstoque } from './saida-estoque';
import { UnidadeSaude } from './unidade-saude';

export interface NovaDispensacao {
  pacienteId: number;
  unidadeSaudeId: number;
  dataReceita: string | null;
  numeroReceita: string | null;
  prescritor: string | null;
  registroPrescritor: string | null;
  compradorNome: string | null;
  compradorDocumento: string | null;
  justificativa: string | null;
  observacao: string | null;
  // Receita da alta do hospital
  receitaId: number | null;
  itens: { loteId: number; quantidade: number; diasTratamento: number | null }[];
}

export interface Dispensacao {
  id: number;
  paciente: Pick<Paciente, 'id' | 'nome' | 'cpf' | 'cns'>;
  unidadeSaude: UnidadeSaude;
  dataReceita: string | null;
  numeroReceita: string | null;
  prescritor: string | null;
  registroPrescritor: string | null;
  compradorNome: string | null;
  compradorDocumento: string | null;
  justificativa: string | null;
  observacao: string | null;
  dataDispensacao: string;
  usuario: { id: number; nome: string };
  // Cada item é uma saída de estoque e pode ser estornado sozinho
  itens: SaidaEstoque[];
}

// Retirada anterior que ainda cobre o paciente
export interface RetiradaRecente {
  data: string;
  produto: string;
  unidade: string;
  quantidade: number;
  tratamentoAte: string | null;
}
