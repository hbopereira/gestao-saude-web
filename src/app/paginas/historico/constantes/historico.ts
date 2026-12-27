import { PERFIS } from '../../../constantes/perfis';

// Nomes das entidades da API, como aparecem para o usuário
export const CADASTROS = [
  { valor: 'Paciente', descricao: 'Paciente' },
  { valor: 'Usuario', descricao: 'Usuário' },
  { valor: 'Produto', descricao: 'Produto' },
  { valor: 'Fornecedor', descricao: 'Fornecedor' },
  { valor: 'UnidadeSaude', descricao: 'Unidade de saúde' },
  { valor: 'Leito', descricao: 'Leito' },
  { valor: 'TipoExame', descricao: 'Exame da lista' },
  { valor: 'Procedimento', descricao: 'Procedimento' },
  { valor: 'Veiculo', descricao: 'Veículo' },
  { valor: 'Motorista', descricao: 'Motorista' },
];

export const CAMPOS: Record<string, string> = {
  alergias: 'Alergias',
  ativo: 'Ativo',
  capacidade: 'Capacidade',
  categoriaCnh: 'Categoria da CNH',
  cbo: 'CBO',
  cnes: 'CNES',
  cnh: 'CNH',
  cnpj: 'CNPJ',
  cns: 'CNS',
  codigo: 'Código',
  codigoCatmat: 'Código CATMAT',
  componenteBnafar: 'Componente BNAFAR',
  concentracao: 'Concentração',
  cpf: 'CPF',
  dataNascimento: 'Data de nascimento',
  email: 'E-mail',
  endereco: 'Endereço',
  estoqueMinimo: 'Estoque mínimo',
  etnia: 'Etnia',
  formaFarmaceutica: 'Forma farmacêutica',
  listaControle: 'Lista de controle',
  login: 'Login',
  modelo: 'Modelo',
  motoristaId: 'Motorista ligado',
  municipioId: 'Município',
  nacionalidade: 'Nacionalidade',
  nome: 'Nome',
  nomeFantasia: 'Nome fantasia',
  nomeMae: 'Nome da mãe',
  perfis: 'Perfis',
  placa: 'Placa',
  prazoReceita: 'Prazo da receita',
  principioAtivo: 'Princípio ativo',
  racaCor: 'Raça/cor',
  razaoSocial: 'Razão social',
  registro: 'Registro no SUS',
  registroConselho: 'Registro no conselho',
  senha: 'Senha',
  setor: 'Setor',
  sexo: 'Sexo',
  telefone: 'Telefone',
  tipo: 'Tipo',
  trocarSenha: 'Trocar senha no próximo acesso',
  validadeCnh: 'Validade da CNH',
};

// Campos de opções: chegam com o código, como SOLUCAO_ORAL
const DE_OPCOES = ['componenteBnafar', 'formaFarmaceutica', 'nacionalidade', 'prazoReceita', 'racaCor', 'registro', 'sexo', 'tipo'];

// Só os que perdem o acento ou são siglas; os demais bastam em minúsculas
const OPCOES: Record<string, string> = {
  AIH: 'AIH',
  AMBULANCIA: 'Ambulância',
  BASICO: 'Básico',
  BPA_CONSOLIDADO: 'BPA consolidado',
  BPA_INDIVIDUALIZADO: 'BPA individualizado',
  CAPSULA: 'Cápsula',
  ESTRATEGICO: 'Estratégico',
  FARMACIA: 'Farmácia',
  INDIGENA: 'Indígena',
  INJETAVEL: 'Injetável',
  MICRO_ONIBUS: 'Micro-ônibus',
  ONIBUS: 'Ônibus',
  SOLUCAO_ORAL: 'Solução oral',
  SUSPENSAO_ORAL: 'Suspensão oral',
  UBS: 'UBS',
};

export function descricaoCadastro(cadastro: string): string {
  return CADASTROS.find((c) => c.valor === cadastro)?.descricao ?? cadastro;
}

export function descricaoCampo(campo: string): string {
  return CAMPOS[campo] ?? campo;
}

export function descricaoValor(campo: string, valor: string | null): string {
  if (valor === null || valor === '') {
    return 'vazio';
  }
  if (campo === 'perfis') {
    return valor.split(', ').map((p) => PERFIS.find((d) => d.valor === p)?.descricao ?? p).join(', ');
  }
  if (campo === 'ativo' || campo === 'trocarSenha') {
    return valor === 'true' ? 'Sim' : 'Não';
  }
  if (campo === 'dataNascimento' || campo === 'validadeCnh') {
    return valor.split('-').reverse().join('/');
  }
  if (DE_OPCOES.includes(campo)) {
    return OPCOES[valor] ?? valor.charAt(0) + valor.slice(1).toLowerCase().replaceAll('_', ' ');
  }
  return valor;
}
