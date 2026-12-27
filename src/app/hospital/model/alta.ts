import { Conduta } from './atendimento';

// Linha da receita para casa. Sem produtoId, o nome foi digitado: o paciente compra fora
export interface ItemReceita {
  produtoId: number | null;
  medicamento: string;
  comoUsar: string;
  dias: number | null;
  quantidade: number;
}

export type LocalRetorno = 'POSTO' | 'HOSPITAL';

// O que o médico preenche na alta. volta fica nulo até ele responder
export interface Alta {
  receita: ItemReceita[];
  volta: LocalRetorno | 'NAO' | null;
  unidadeSaudeId: number | null;
  ate: string;
  recado: string;
}

export interface Posto {
  id: number;
  nome: string;
}

// O papel que o paciente leva
export interface ReceitaImpressa {
  paciente: string;
  nascimento: string;
  endereco: string | null;
  orientacoes: string | null;
  receita: {
    emitidaEm: string;
    validaAte: string;
    prescritor: string;
    registroPrescritor: string | null;
    itens: ItemReceita[];
  };
}

// O que sai no papel na alta
export interface ImpressaoAlta {
  atendimentoId: number;
  receita: boolean;
  exames: boolean;
}

// Quem teve alta ou foi transferido desde ontem
export interface ItemSaida {
  id: number;
  senha: string;
  pacienteNome: string;
  conduta: Conduta;
  destino: string | null;
  chegadaEm: string;
  encerradoEm: string;
  comReceita: boolean;
  // Só quando o médico atendeu no papel
  digitadoPor: string | null;
  // Só de quem esteve internado
  internacaoId: number | null;
  // Óbito em que falta o número do documento oficial
  semDeclaracaoObito: boolean;
  // Há exame para fazer depois da alta
  comPedidoExame: boolean;
  chegouEm: string | null;
}

export type ResultadoRetorno = 'COMPARECEU' | 'REMARCADO' | 'NAO_LOCALIZADO';

// Sem dados clínicos: só o recado do médico
export interface ItemRetorno {
  id: number;
  pacienteNome: string;
  telefone: string | null;
  posto: string | null;
  ate: string;
  recado: string | null;
  status: 'PENDENTE' | 'COMPARECEU' | 'NAO_LOCALIZADO';
  observacao: string | null;
  registradoEm: string | null;
  registradoPor: string | null;
  farmacia: { itens: number; entregues: number } | null;
}
