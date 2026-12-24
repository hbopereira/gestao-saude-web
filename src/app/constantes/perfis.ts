// Mesmos valores do enum Perfil da API
export const ADMIN = 'ADMIN';
export const FARMACIA = 'FARMACIA';
export const TRANSPORTE = 'TRANSPORTE';
export const RECEPCAO = 'RECEPCAO';
export const ENFERMAGEM = 'ENFERMAGEM';
export const MEDICO = 'MEDICO';
export const POSTO = 'POSTO';
export const FATURAMENTO = 'FATURAMENTO';

export const DO_HOSPITAL = [ADMIN, RECEPCAO, ENFERMAGEM, MEDICO];

export const PERFIS = [
  { valor: ADMIN, descricao: 'Administrador' },
  { valor: FARMACIA, descricao: 'Farmácia' },
  { valor: TRANSPORTE, descricao: 'Transporte' },
  { valor: RECEPCAO, descricao: 'Recepção do hospital' },
  { valor: ENFERMAGEM, descricao: 'Enfermagem' },
  { valor: MEDICO, descricao: 'Médico' },
  { valor: POSTO, descricao: 'Posto de saúde' },
  { valor: FATURAMENTO, descricao: 'Faturamento do hospital' },
];
