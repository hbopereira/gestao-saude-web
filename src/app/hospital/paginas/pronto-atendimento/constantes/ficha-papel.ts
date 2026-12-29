import { Risco } from '../../../model/atendimento';

// Os nomes que a ficha de papel usa para cada cor
export const CARATER_ATENDIMENTO: { risco: Risco; descricao: string }[] = [
  { risco: 'VERMELHO', descricao: 'Emergência' },
  { risco: 'LARANJA', descricao: 'Muito urgente' },
  { risco: 'AMARELO', descricao: 'Urgente' },
  { risco: 'VERDE', descricao: 'Pouco urgente' },
  { risco: 'AZUL', descricao: 'Não urgente' },
];

// Cabeçalho da ficha de papel
export const ENTIDADE = {
  nome: 'Prefeitura Municipal de Godoy Moreira',
  cnpj: '81.392.656/0001-07',
  endereco: 'Rua Ozório da Silva Passos, 655',
  municipio: 'Godoy Moreira',
  uf: 'PR',
  cep: '86938-000',
};
