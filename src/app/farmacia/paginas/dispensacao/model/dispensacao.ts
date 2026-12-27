import { PacienteResumo } from '../../../../model/paciente';
import { Lote } from '../../../model/lote';
import { UnidadeSaudeResumo } from '../../../model/unidade-saude';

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

export interface ItemDispensado {
  id: number;
  lote: Lote;
  quantidade: number;
  diasTratamento: number | null;
  estornadoEm: string | null;
  estornadoPor: { id: number; nome: string } | null;
  motivoEstorno: string | null;
}

export interface Dispensacao {
  id: number;
  paciente: PacienteResumo;
  unidadeSaude: UnidadeSaudeResumo;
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
  itens: ItemDispensado[];
}

// Retirada anterior que ainda cobre o paciente
export interface RetiradaRecente {
  data: string;
  produto: string;
  unidade: string;
  quantidade: number;
  tratamentoAte: string | null;
}
