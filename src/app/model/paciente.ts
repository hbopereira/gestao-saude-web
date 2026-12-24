// Informe CPF ou CNS (cartão do SUS); os dois também pode
export interface Paciente {
  id?: number;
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
