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
