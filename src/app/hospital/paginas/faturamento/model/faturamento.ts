import { Nacionalidade, RacaCor, Sexo } from '../../../../model/paciente';
import { Conduta } from '../../../model/atendimento';

// Em que documento o SUS recebe o procedimento
export type Registro = 'BPA_CONSOLIDADO' | 'BPA_INDIVIDUALIZADO' | 'AIH';

// Para escolher e para o laudo
export interface ProcedimentoResumo {
  id: number;
  codigo: string;
  nome: string;
}

export interface Procedimento {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  codigo: string;
  nome: string;
  registro: Registro;
  ativo?: boolean;
}

export type SituacaoAih = 'INTERNADO' | 'FALTAM_DADOS' | 'SEM_NUMERO' | 'PRONTA' | 'ENVIADA' | 'VENCIDA';
export type TipoPendencia = 'PACIENTE' | 'PROFISSIONAL' | 'CID';

export interface ResumoMes {
  atendimentos: number;
  prontos: number;
  internacoesComAlta: number;
  procedimentoAtendimento: ProcedimentoResumo | null;
  pacientes: number;
  profissionais: number;
  atendimentosSemCid: number;
  aihs: Partial<Record<SituacaoAih, number>>;
}

export interface Pendencia {
  id: number;
  nome: string;
  quando: string | null;
  diagnostico: string | null;
  quantidade: number;
}

export interface ItemAih {
  internacaoId: number;
  paciente: string;
  internadaEm: string;
  encerradaEm: string | null;
  numero: string | null;
  situacao: SituacaoAih;
}

export interface FichaAih {
  internacaoId: number;
  situacao: SituacaoAih;
  paciente: {
    id: number;
    nome: string;
    cpf: string | null;
    cns: string | null;
    nascimento: string;
    nomeMae: string | null;
    telefone: string | null;
    endereco: string | null;
    sexo: Sexo | null;
    racaCor: RacaCor | null;
    etnia: string | null;
    nacionalidade: Nacionalidade | null;
    municipio: string | null;
    completo: boolean;
  };
  medico: { id: number; nome: string; registroConselho: string | null; cns: string | null; cbo: string | null; completo: boolean };
  pedidaEm: string;
  internadaEm: string;
  encerradaEm: string | null;
  saida: Conduta | null;
  resumoAlta: string | null;
  diagnostico: string | null;
  sintomas: string | null;
  justificativa: string | null;
  exames: string | null;
  cid: string | null;
  carater: string | null;
  procedimentoPedido: ProcedimentoResumo | null;
  procedimentoRealizado: ProcedimentoResumo | null;
  numero: string | null;
  autorizador: string | null;
  motivoSaida: string | null;
  enviadaEm: string | null;
  hospital: string | null;
  cnes: string | null;
}

export interface Laudo {
  sintomas: string | null;
  justificativa: string | null;
  exames: string | null;
  cid: string | null;
  carater: string | null;
  procedimentoPedidoId: number | null;
  procedimentoRealizadoId: number | null;
  numero: string | null;
  autorizador: string | null;
  motivoSaida: string | null;
}

export interface CadastroSus {
  cns: string | null;
  cbo: string | null;
}
