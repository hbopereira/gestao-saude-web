import { ItemReceita, LocalRetorno } from '../../../model/alta';
import { Conduta } from '../../../model/atendimento';
import { BalancoDia } from './liquido';
import { ViaMedicacao } from '../../../model/medicacao';

export type TipoFolha = 'prescricao' | 'evolucao' | 'resumo';

export interface Assinatura {
  nome: string;
  registro: string | null;
}

export interface CabecalhoFolha {
  paciente: string;
  nascimento: string;
  cns: string | null;
  nomeMae: string | null;
  alergias: string | null;
  setor: string | null;
  leito: string | null;
  internadaEm: string | null;
  encerradaEm: string | null;
  diagnostico: string;
  cid: string | null;
}

export interface MedicamentoFolha {
  nome: string;
  dose: string;
  via: ViaMedicacao;
  cadaHoras: number | null;
  seNecessario: boolean;
  condicao: string | null;
  horarios: string[];
}

export interface FolhaPrescricao {
  cabecalho: CabecalhoFolha;
  impressaEm: string;
  cuidados: string | null;
  sinaisCadaHoras: number;
  medicamentos: MedicamentoFolha[];
  assinaturas: Assinatura[];
}

export interface FolhaEvolucao {
  cabecalho: CabecalhoFolha;
  inicio: string;
  fim: string;
  registros: { tipo: 'MEDICO' | 'ENFERMAGEM' | 'EXAME'; quando: string; autor: Assinatura; texto: string }[];
  // Um por dia com registro
  liquidos: BalancoDia[];
}

export interface FolhaResumo {
  cabecalho: CabecalhoFolha;
  conduta: Conduta;
  destino: string | null;
  resumo: string | null;
  orientacoes: string | null;
  exames: { nome: string; prontoEm: string; resultado: string }[];
  receita: ItemReceita[];
  retorno: { local: LocalRetorno; posto: string | null; ate: string; recado: string | null } | null;
  obitoEm: string | null;
  declaracaoObito: string | null;
  // Nulo nas saídas registradas antes de o sistema guardar
  medico: Assinatura | null;
}
