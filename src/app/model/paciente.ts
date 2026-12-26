export type Sexo = 'MASCULINO' | 'FEMININO';
export type RacaCor = 'BRANCA' | 'PRETA' | 'PARDA' | 'AMARELA' | 'INDIGENA';
export type Nacionalidade = 'BRASILEIRA' | 'ESTRANGEIRA';

// O que o SUS pede no faturamento; pode ser completado depois
export interface DadosSus {
  sexo?: Sexo | null;
  racaCor?: RacaCor | null;
  etnia?: string | null;
  nacionalidade?: Nacionalidade | null;
  municipioId?: number | null;
}

// O que as outras telas mostram do paciente
export interface PacienteResumo {
  id: number;
  nome: string;
  cpf: string | null;
  cns: string | null;
}

// Linha da lista de pacientes. O resto do cadastro só vem ao abrir
export interface ItemPaciente extends PacienteResumo {
  nomeMae: string | null;
  dataNascimento: string;
  telefone: string | null;
  ativo: boolean;
}

// Informe CPF ou CNS (cartão do SUS); os dois também pode
export interface Paciente extends DadosSus {
  id?: number;
  // Devolvida à API ao salvar, para não apagar a alteração de outra pessoa
  versao?: number;
  nome: string;
  cpf: string | null;
  cns: string | null;
  dataNascimento: string;
  nomeMae: string | null;
  telefone: string | null;
  endereco: string | null;
  alergias?: string | null;
  ativo?: boolean;
}
