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
  { valor: 'Viagem', descricao: 'Viagem' },
  { valor: 'Atendimento', descricao: 'Atendimento' },
  { valor: 'Internacao', descricao: 'Internação' },
  { valor: 'Aih', descricao: 'AIH' },
  { valor: 'ConfiguracaoHospital', descricao: 'Configurações do hospital' },
  { valor: 'LimiteSinal', descricao: 'Limite dos sinais vitais' },
  { valor: 'PrazoRisco', descricao: 'Prazo da classificação de risco' },
  { valor: 'Lote', descricao: 'Lote' },
  { valor: 'InventarioItem', descricao: 'Contagem do inventário' },
];

export const CAMPOS: Record<string, string> = {
  alergias: 'Alergias',
  altaPrevista: 'Alta prevista',
  ativo: 'Ativo',
  autorizador: 'Autorizador',
  avaliacao: 'Avaliação médica',
  avisoVisitas: 'Aviso para as visitas',
  capacidade: 'Capacidade',
  carater: 'Caráter',
  categoriaCnh: 'Categoria da CNH',
  cbo: 'CBO',
  chaveTv: 'Chave da TV',
  chegouDestinoEm: 'Chegou ao destino em',
  cid: 'CID',
  cnes: 'CNES',
  cnh: 'CNH',
  cnpj: 'CNPJ',
  cnpjFabricante: 'CNPJ do fabricante',
  cns: 'CNS',
  codigo: 'Código',
  codigoCatmat: 'Código CATMAT',
  componenteBnafar: 'Componente BNAFAR',
  concentracao: 'Concentração',
  cpf: 'CPF',
  dataNascimento: 'Data de nascimento',
  declaracaoObito: 'Declaração de óbito',
  destino: 'Destino',
  diagnostico: 'Diagnóstico',
  email: 'E-mail',
  endereco: 'Endereço',
  enviadaEm: 'Mês do envio ao SUS',
  estoqueMinimo: 'Estoque mínimo',
  etnia: 'Etnia',
  exames: 'Exames do laudo',
  formaFarmaceutica: 'Forma farmacêutica',
  justificativa: 'Justificativa do laudo',
  kmRetorno: 'Km final',
  kmSaida: 'Km inicial',
  leito: 'Leito',
  listaControle: 'Lista de controle',
  login: 'Login',
  maximo: 'Maior valor',
  minimo: 'Menor valor',
  minutos: 'Espera máxima, em minutos',
  modelo: 'Modelo',
  motivoCancelamento: 'Cancelada, com o motivo',
  motivoDesistencia: 'Desistência, com o motivo',
  motivoSaida: 'Motivo da saída',
  motorista: 'Motorista',
  motoristaId: 'Motorista ligado',
  municipioId: 'Município',
  nacionalidade: 'Nacionalidade',
  nome: 'Nome',
  nomeFantasia: 'Nome fantasia',
  nomeMae: 'Nome da mãe',
  numero: 'Número da AIH',
  observacao: 'Observação',
  ocorrencia: 'Ocorrência',
  passageiros: 'Total de passageiros',
  perfis: 'Perfis',
  pessoas: 'Pessoas',
  placa: 'Placa',
  plantaoDia: 'Começo do plantão do dia',
  plantaoNoite: 'Começo do plantão da noite',
  prazoExameDias: 'Prazo do exame depois da alta, em dias',
  prazoReceita: 'Prazo da receita',
  principioAtivo: 'Princípio ativo',
  procedimentoAtendimentoId: 'Procedimento do pronto-atendimento',
  procedimentoPedido: 'Procedimento pedido',
  procedimentoRealizado: 'Procedimento realizado',
  quantidadeContada: 'Quantidade contada',
  racaCor: 'Raça/cor',
  razaoSocial: 'Razão social',
  registro: 'Registro no SUS',
  registroConselho: 'Registro no conselho',
  retornoEm: 'Voltou em',
  retornoPrevisto: 'Retorno previsto',
  risco: 'Classificação de risco',
  principal: 'Unidade em que fica',
  satelitePadraoId: 'Farmácia satélite que já vem escolhida',
  saidaEm: 'Saiu em',
  saidaPrevista: 'Saída prevista',
  senha: 'Senha',
  setor: 'Setor',
  sexo: 'Sexo',
  sintomas: 'Sintomas do laudo',
  status: 'Situação',
  telefone: 'Telefone',
  tipo: 'Tipo',
  trocarSenha: 'Trocar senha no próximo acesso',
  unidadeSaudeId: 'Unidade de saúde',
  validade: 'Validade',
  validadeCnh: 'Validade da CNH',
  validadeReceitaDias: 'Validade da receita, em dias',
  valorUnitario: 'Valor unitário',
  veiculo: 'Veículo',
  visitaFim: 'Fim das visitas',
  visitaInicio: 'Começo das visitas',
  visitantesPorPaciente: 'Visitantes por paciente',
};

const DATAS = ['altaPrevista', 'chegouDestinoEm', 'dataNascimento', 'retornoEm', 'retornoPrevisto', 'saidaEm', 'saidaPrevista',
  'validade', 'validadeCnh'];

// Campos de opções: chegam com o código, como SOLUCAO_ORAL
const DE_OPCOES = ['carater', 'componenteBnafar', 'formaFarmaceutica', 'motivoSaida', 'nacionalidade', 'prazoReceita', 'racaCor',
  'registro', 'risco', 'sexo', 'status', 'tipo'];

// Só os que perdem o acento ou são siglas; os demais bastam em minúsculas
const OPCOES: Record<string, string> = {
  ACIDENTE_TRAJETO: 'Acidente no trajeto',
  SATELITE: 'Farmácia satélite',
  AIH: 'AIH',
  AMBULANCIA: 'Ambulância',
  BASICO: 'Básico',
  BPA_CONSOLIDADO: 'BPA consolidado',
  BPA_INDIVIDUALIZADO: 'BPA individualizado',
  CAPSULA: 'Cápsula',
  ESTRATEGICO: 'Estratégico',
  EVASAO: 'Evasão',
  FARMACIA: 'Farmácia',
  INDIGENA: 'Indígena',
  INJETAVEL: 'Injetável',
  INTERNACAO_DOMICILIAR: 'Internação domiciliar',
  MICRO_ONIBUS: 'Micro-ônibus',
  OBITO_IML: 'Óbito, declaração do IML',
  OBITO_MEDICO: 'Óbito, declaração do médico',
  OBITO_SVO: 'Óbito, declaração do SVO',
  ONIBUS: 'Ônibus',
  OUTRAS_LESOES: 'Outras lesões',
  OUTRO_ACIDENTE_TRANSITO: 'Outro acidente de trânsito',
  PARTO_ALTA_MAE_BEBE_FICA: 'Alta da mãe, bebê permanece',
  PARTO_ALTA_MAE_E_BEBE: 'Alta da mãe e do bebê',
  PARTO_ALTA_MAE_OBITO_BEBE: 'Alta da mãe e óbito do bebê',
  PARTO_ALTA_MAE_OBITO_FETAL: 'Alta da mãe e óbito fetal',
  PARTO_OBITO_GESTANTE_E_CONCEPTO: 'Óbito da gestante e do concepto',
  PARTO_OBITO_MAE_ALTA_BEBE: 'Óbito da mãe e alta do bebê',
  PARTO_OBITO_MAE_BEBE_FICA: 'Óbito da mãe, bebê permanece',
  SOLUCAO_ORAL: 'Solução oral',
  SUSPENSAO_ORAL: 'Suspensão oral',
  TRANSFERENCIA: 'Transferência',
  UBS: 'UBS',
  URGENCIA: 'Urgência',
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
  if (campo === 'enviadaEm') {
    return valor.substring(5, 7) + '/' + valor.substring(0, 4);
  }
  // Datas, com ou sem hora, e horários: cada um chega sempre no mesmo formato
  const data = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d:\d\d))?/.exec(valor);
  if (DATAS.includes(campo) && data) {
    return `${data[3]}/${data[2]}/${data[1]}` + (data[4] ? ' ' + data[4] : '');
  }
  if (campo === 'valorUnitario') {
    return 'R$ ' + Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }
  if (campo === 'minimo' || campo === 'maximo') {
    return valor.replace('.', ',');
  }
  if (campo === 'kmSaida' || campo === 'kmRetorno') {
    return Number(valor).toLocaleString('pt-BR');
  }
  if (DE_OPCOES.includes(campo)) {
    return OPCOES[valor] ?? valor.charAt(0) + valor.slice(1).toLowerCase().replaceAll('_', ' ');
  }
  return valor;
}
