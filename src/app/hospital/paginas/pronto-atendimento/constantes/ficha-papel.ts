import { Conduta, Risco } from '../../../model/atendimento';

// Encaminhamentos da ficha de papel, com os nomes que estão nela
export const ENCAMINHAMENTOS_PAPEL: { valor: Conduta; descricao: string; icone: string; ajuda: string }[] = [
  { valor: 'ALTA', descricao: 'Alta ou ambulatório', icone: 'bi-house-check', ajuda: 'Encerra o atendimento' },
  { valor: 'INTERNACAO', descricao: 'Internação', icone: 'bi-hospital', ajuda: 'O paciente vai para a lista de quem espera leito' },
  { valor: 'TRANSFERENCIA', descricao: 'Outro hospital', icone: 'bi-truck-front', ajuda: 'Com a ambulância do município, o paciente fica na lista até ela sair' },
  { valor: 'OBITO', descricao: 'Óbito', icone: 'bi-file-earmark-text', ajuda: 'Encerra o atendimento' },
];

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
