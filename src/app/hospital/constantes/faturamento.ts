import { Registro, SituacaoAih } from '../model/faturamento';

// Funções, e não constantes: assim funcionam em qualquer ordem de carregamento dos arquivos

export function registrosSus(): { valor: Registro; descricao: string }[] {
  return [
    { valor: 'BPA_CONSOLIDADO', descricao: 'BPA consolidado (só a quantidade)' },
    { valor: 'BPA_INDIVIDUALIZADO', descricao: 'BPA individualizado (um por paciente)' },
    { valor: 'AIH', descricao: 'AIH (internação)' },
  ];
}

export function situacoesAih(): Record<SituacaoAih, { descricao: string; cor: string }> {
  return {
    INTERNADO: { descricao: 'Ainda internado', cor: 'text-bg-light border' },
    FALTAM_DADOS: { descricao: 'Faltam dados', cor: 'text-bg-warning' },
    SEM_NUMERO: { descricao: 'Sem número da AIH', cor: 'text-bg-warning' },
    PRONTA: { descricao: 'Pronta', cor: 'text-bg-success' },
    ENVIADA: { descricao: 'Enviada', cor: 'text-bg-secondary' },
    VENCIDA: { descricao: 'Prazo perdido', cor: 'text-bg-danger' },
  };
}

// Tabela do SUS, do 01 ao 06
export function carateres() {
  return [
    { valor: 'ELETIVO', descricao: '01 - Eletivo' },
    { valor: 'URGENCIA', descricao: '02 - Urgência' },
    { valor: 'ACIDENTE_TRABALHO', descricao: '03 - Acidente no trabalho' },
    { valor: 'ACIDENTE_TRAJETO', descricao: '04 - Acidente no trajeto para o trabalho' },
    { valor: 'OUTRO_ACIDENTE_TRANSITO', descricao: '05 - Outro acidente de trânsito' },
    { valor: 'OUTRAS_LESOES', descricao: '06 - Outras lesões e envenenamentos' },
  ];
}

// Motivos de apresentação da AIH, com o código da tabela do SUS
export function motivosSaida() {
  return [
    { grupo: 'Alta', motivos: [
      { valor: 'ALTA_CURADO', descricao: '1.1 - Alta curado' },
      { valor: 'ALTA_MELHORADO', descricao: '1.2 - Alta melhorado' },
      { valor: 'ALTA_A_PEDIDO', descricao: '1.4 - Alta a pedido' },
      { valor: 'ALTA_COM_RETORNO', descricao: '1.5 - Alta com previsão de retorno' },
      { valor: 'EVASAO', descricao: '1.6 - Alta por evasão' },
      { valor: 'ALTA_OUTROS', descricao: '1.8 - Alta por outros motivos' },
    ] },
    { grupo: 'Transferência', motivos: [
      { valor: 'TRANSFERENCIA', descricao: '3.1 - Para outro estabelecimento' },
      { valor: 'INTERNACAO_DOMICILIAR', descricao: '3.2 - Para internação domiciliar' },
    ] },
    { grupo: 'Óbito', motivos: [
      { valor: 'OBITO_MEDICO', descricao: '4.1 - Declaração do médico assistente' },
      { valor: 'OBITO_IML', descricao: '4.2 - Declaração do IML' },
      { valor: 'OBITO_SVO', descricao: '4.3 - Declaração do SVO' },
    ] },
    { grupo: 'Parto', motivos: [
      { valor: 'PARTO_ALTA_MAE_E_BEBE', descricao: '6.1 - Alta da mãe e do bebê' },
      { valor: 'PARTO_ALTA_MAE_BEBE_FICA', descricao: '6.2 - Alta da mãe, bebê continua' },
      { valor: 'PARTO_ALTA_MAE_OBITO_BEBE', descricao: '6.3 - Alta da mãe, óbito do bebê' },
      { valor: 'PARTO_ALTA_MAE_OBITO_FETAL', descricao: '6.4 - Alta da mãe, óbito fetal' },
      { valor: 'PARTO_OBITO_GESTANTE_E_CONCEPTO', descricao: '6.5 - Óbito da gestante e do concepto' },
      { valor: 'PARTO_OBITO_MAE_ALTA_BEBE', descricao: '6.6 - Óbito da mãe, alta do bebê' },
      { valor: 'PARTO_OBITO_MAE_BEBE_FICA', descricao: '6.7 - Óbito da mãe, bebê continua' },
    ] },
    { grupo: 'Outro', motivos: [{ valor: 'ENCERRAMENTO_ADMINISTRATIVO', descricao: '5.1 - Encerramento administrativo' }] },
  ];
}
