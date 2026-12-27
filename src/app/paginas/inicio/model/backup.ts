export interface SituacaoBackup {
  situacao: 'EM_DIA' | 'ATRASADO' | 'FALHOU' | 'SEM_REGISTRO' | 'NAO_ACOMPANHADO';
  ultimoEm: string | null;
  motivo: string | null;
}
